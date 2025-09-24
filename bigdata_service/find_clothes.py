from pyspark.sql.functions import col, rand

# 카테고리 이름과 Parquet에 저장된 ID를 매핑하는 딕셔너리입니다.
CATEGORY_MAP = {
    "coat": 1, "jacket": 2, "jumper": 3, "cardigan": 4, "blouse": 5,
    "t-shirt": 6, "sweater": 7, "shirt": 8, "vest": 9,
    "onepiece(dress)": 10, "onepiece(jumpsuite)": 11, "bottom": 12
}

def find_one_image(spark, category_name, color, fiber_composition):
    """
    HDFS에 미리 처리된 Parquet 데이터를 검색하여 조건에 맞는 이미지 정보를 반환합니다.
    성공 시 이미지 경로와 카테고리 이름이 담긴 딕셔너리를, 실패 시 에러 정보가 담긴 딕셔너리를 반환합니다.
    """
    # 1. HDFS에 저장된 Parquet 데이터를 불러옵니다. 이 데이터는 정제되어 있어 조회가 매우 빠릅니다.
    # 사용자가 확인한 정확한 경로를 사용합니다.
    processed_path = "hdfs:///user/ubuntu/processed_data"
    df = spark.read.parquet(processed_path)

    # API로 받은 카테고리 이름을 ID로 변환합니다.
    category_id = CATEGORY_MAP.get(category_name)
    if category_id is None:
        # 유효하지 않은 카테고리일 경우, API 서버에서 처리하기 쉽도록 에러 딕셔너리를 반환합니다.
        return {"error": f"유효하지 않은 카테고리입니다: {category_name}"}

    # 2. 사용자가 요청한 모든 조건(카테고리, 색상, 재질)으로 데이터를 필터링합니다.
    # Parquet 컬럼 이름이 'category', 'color' 등으로 단순화되었다고 가정합니다.
    result_df = df.filter(
        (col("category") == category_id) &
        (col("color") == color) &
        (col("fiber_composition") == fiber_composition)
    )

    # 3. 폴백(Fallback) 전략: 만약 위 조건으로 결과가 없으면, 재질 조건을 제외하고 다시 검색합니다.
    if result_df.count() == 0:
        print(f"'{color} {fiber_composition} {category_name}'에 대한 결과 없음. 조건을 완화하여 재검색...")
        result_df = df.filter(
            (col("category") == category_id) &
            (col("color") == color)
        )

    # 4. 최종 후보군에서 무작위로 하나의 이미지를 선택합니다.
    if result_df.count() > 0:
        final_row = result_df.orderBy(rand()).limit(1).first()
        if final_row:
            # Parquet에 저장된 원본 이미지 경로를 가져옵니다.
            image_path = final_row["image_path"]
            print(f"선택된 이미지 원본 경로: {image_path}")
            # API 서버가 이미지 경로를 구성할 때 카테고리 정보가 필요하므로 함께 반환합니다.
            return {"path": image_path, "category": category_name}

    # 최종적으로 대안 상품도 찾지 못했을 경우
    print("대안 상품도 찾지 못했습니다.")
    return {"error": "조건에 맞는 이미지를 찾지 못했습니다."}