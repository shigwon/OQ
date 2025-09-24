from pyspark.sql.functions import col, rand

# HDFS 경로와 카테고리 맵을 상수로 정의하여 관리 용이성을 높입니다.
HDFS_PROCESSED_PATH = "hdfs://172.17.0.1:9000/user/ubuntu/processed_data"
CATEGORY_MAP = {
    "coat": 1, "jacket": 2, "jumper": 3, "cardigan": 4, "blouse": 5,
    "t-shirt": 6, "sweater": 7, "shirt": 8, "vest": 9,
    "onepiece(dress)": 10, "onepiece(jumpsuite)": 11, "bottom": 12
}

def _find_single_item(df, criteria):
    """
    (내부 헬퍼 함수) DataFrame과 검색 조건(dict)을 받아 단일 아이템의 경로를 찾습니다.
    기존 find_one_image의 핵심 로직을 담당합니다.
    """
    category_name = criteria.get('category')
    color = criteria.get('color')
    material = criteria.get('material')

    if not all([category_name, color, material]):
        return None # 필수 조건 누락 시 None 반환

    category_id = CATEGORY_MAP.get(category_name)
    if category_id is None:
        print(f"Warning: 잘못된 카테고리 이름입니다: {category_name}")
        return None

    # 1. 모든 조건으로 필터링
    result_df = df.filter(
        (col("category") == category_id) &
        (col("color") == color) &
        (col("fiber_composition") == material)
    )

    # 2. 결과가 없으면 재질(material) 조건을 제외하고 재검색 (폴백)
    if result_df.count() == 0:
        result_df = df.filter(
            (col("category") == category_id) &
            (col("color") == color)
        )

    # 3. 최종 후보 중 랜덤으로 하나를 선택하여 경로 반환
    if result_df.count() > 0:
        final_row = result_df.orderBy(rand()).limit(1).first()
        return final_row["image_path"] if final_row else None

    return None # 최종적으로도 못 찾으면 None 반환

def find_outfit_set(spark, top_criteria, bottom_criteria):
    """
    상의와 하의 조건(dict)을 각각 받아, 조건에 맞는 옷 세트의 이미지 경로를 반환합니다.
    api_server.py의 '/find-outfits' 엔드포인트에서 호출됩니다.
    """
    try:
        # 1. Parquet 데이터를 한 번만 불러와서 재사용합니다. (효율성)
        df = spark.read.parquet(HDFS_PROCESSED_PATH)

        # 2. 내부 헬퍼 함수를 호출하여 상의와 하의를 각각 찾습니다.
        top_path = _find_single_item(df, top_criteria)
        bottom_path = _find_single_item(df, bottom_criteria)

        # 3. 두 아이템을 모두 찾았는지 확인합니다.
        if top_path and bottom_path:
            print(f"세트 찾기 성공: TOP({top_path}), BOTTOM({bottom_path})")
            return {
                "top_image_path": top_path,
                "bottom_image_path": bottom_path
            }
        else:
            # 둘 중 하나라도 찾지 못한 경우
            error_msg = "조건에 맞는"
            if not top_path: error_msg += " 상의를"
            if not bottom_path: error_msg += " 하의를"
            if not top_path and not bottom_path: error_msg = "조건에 맞는 상의와 하의를"
            print(f"세트 찾기 실패: {error_msg} 찾을 수 없습니다.")
            return {"error": f"{error_msg} 찾을 수 없습니다."}

    except Exception as e:
        print(f"HDFS 데이터 처리 중 오류 발생: {e}")
        return {"error": f"HDFS 데이터를 처리하는 중 오류가 발생했습니다: {str(e)}"}

def find_one_image(spark, category_name, color, fiber_composition):
    """
    [리팩토링] 기존 함수는 호환성을 위해 유지하되, 내부적으로는 헬퍼 함수를 호출하도록 변경합니다.
    """
    try:
        df = spark.read.parquet(HDFS_PROCESSED_PATH)
        criteria = {
            "category": category_name,
            "color": color,
            "material": fiber_composition
        }

        image_path = _find_single_item(df, criteria)

        if image_path:
            print(f"선택된 이미지 원본 경로: {image_path}")
            return {"path": image_path, "category": category_name}
        else:
            print("조건에 맞는 상품을 최종적으로 찾지 못했습니다.")
            return {"error": "조건에 맞는 이미지를 찾을 수 없습니다."}

    except Exception as e:
        print(f"HDFS 데이터 처리 중 오류 발생: {e}")
        return {"error": f"HDFS 데이터를 처리하는 중 오류가 발생했습니다: {str(e)}"}