from pyspark.sql.functions import col, rand

# HDFS 경로와 카테고리 맵을 상수로 정의하여 관리 용이성을 높입니다.
HDFS_PROCESSED_PATH = "hdfs://172.17.0.1:9000/user/ubuntu/processed_data"
CATEGORY_MAP = {
    "coat": 1, "jacket": 2, "jumper": 3, "cardigan": 4, "blouse": 5,
    "t-shirt": 6, "sweater": 7, "shirt": 8, "vest": 9,
    "onepiece(dress)": 10, "onepiece(jumpsuite)": 11, "bottom": 12
}

def _find_item_with_fallback(df, criteria):
    """
    다단계 폴백 전략을 사용하여 아이템을 검색합니다.
    어떤 경우에도 카테고리 내에서 아이템을 찾아 반환.
    """
    category_name = criteria.get('category')
    color = criteria.get('color')
    material = criteria.get('material')

    category_id = CATEGORY_MAP.get(category_name)
    if category_id is None:
        print(f"Warning: 잘못된 카테고리 이름입니다: {category_name}")
        return None # 카테고리 자체가 없으면 검색 불가

    # 0단계: 해당 카테고리의 모든 상품을 기본 후보로 설정
    df_category = df.filter(col("category") == category_id)
    # 만약 해당 카테고리 데이터가 아예 없다면 여기서 종료
    if df_category.limit(1).rdd.isEmpty():
        return None

    # --- 4단계 폴백(Fallback) 검색 시작 ---

    # 1순위: 모든 조건(카테고리 + 색상 + 재질)으로 검색
    print(f"1순위 검색: {category_name}, {color}, {material}")
    result_df = df_category.filter(
        (col("color") == color) &
        (col("fiber_composition") == material)
    )
    if not result_df.limit(1).rdd.isEmpty():
        print("1순위 검색 성공.")
        final_row = result_df.orderBy(rand()).limit(1).first()
        return final_row["image_path"]

    # 2순위: 재질 제외 (카테고리 + 색상)
    print(f"1순위 실패. 2순위 검색 (재질 제외): {category_name}, {color}")
    result_df = df_category.filter(col("color") == color)
    if not result_df.limit(1).rdd.isEmpty():
        print("2순위 검색 성공.")
        final_row = result_df.orderBy(rand()).limit(1).first()
        return final_row["image_path"]

    # 3순위: 색상 제외 (카테고리 + 재질)
    print(f"2순위 실패. 3순위 검색 (색상 제외): {category_name}, {material}")
    result_df = df_category.filter(col("fiber_composition") == material)
    if not result_df.limit(1).rdd.isEmpty():
        print("3순위 검색 성공.")
        final_row = result_df.orderBy(rand()).limit(1).first()
        return final_row["image_path"]

    # 4순위: 카테고리 내 랜덤 추천
    print(f"3순위 실패. 4순위 검색 (카테고리 내 랜덤): {category_name}")
    final_row = df_category.orderBy(rand()).limit(1).first()
    print("✅ 4순위 검색 성공.")
    return final_row["image_path"]

def find_outfit_set(spark, top_criteria, bottom_criteria):
    """
    상의와 하의 조건을 받아, 고도화된 폴백 전략으로 옷 세트를 찾습니다.
    """
    try:
        df = spark.read.parquet(HDFS_PROCESSED_PATH)

        top_path = _find_item_with_fallback(df, top_criteria)
        bottom_path = _find_item_with_fallback(df, bottom_criteria)

        result = {}
        if top_path:
            result["top_image_path"] = top_path
        else:
            # 카테고리 자체가 잘못된 경우
            result["error"] = f"잘못된 상의 카테고리({top_criteria.get('category')})입니다."

        if bottom_path:
            result["bottom_image_path"] = bottom_path
        else:
            # 기존 에러 메시지에 덧붙이거나 새로 만듭니다.
            error_msg = f"잘못된 하의 카테고리({bottom_criteria.get('category')})입니다."
            if "error" in result:
                result["error"] += " " + error_msg
            else:
                result["error"] = error_msg

        return result

    except Exception as e:
        print(f"HDFS 데이터 처리 중 오류 발생: {e}")
        return {"error": f"HDFS 데이터를 처리하는 중 오류가 발생했습니다: {str(e)}"}