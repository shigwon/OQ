from pyspark.sql.functions import col, rand

CATEGORY_MAP = {
    "coat": 1, "jacket": 2, "jumper": 3, "cardigan": 4, "blouse": 5,
    "t-shirt": 6, "sweater": 7, "shirt": 8, "vest": 9,
    "onepiece(dress)": 10, "onepiece(jumpsuite)": 11, "bottom": 12
}

def find_one_image(spark, category_name, color, fiber_composition):
    """
    HDFS에 미리 처리된 Parquet 데이터를 검색하여 조건에 맞는 이미지 경로를 반환합니다.
    """
    # 1. Parquet 데이터를 불러옵니다. 이 데이터는 작고 정제되어 있어 조회가 매우 빠릅니다.
    processed_path = "hdfs://j13c202a.p.ssafy.io:8000/user/ubuntu/processed_data"
    df = spark.read.parquet(processed_path)

    # 카테고리 이름을 ID로 변환
    category_id = CATEGORY_MAP.get(category_name)
    if category_id is None:
        return {"error": f"Invalid category: {category_name}"}

    # 2. 사용자가 요청한 조건으로 필터링
    result_df = df.filter(
        (col("category") == category_id) &
        (col("color") == color) &
        (col("fiber_composition") == fiber_composition)
    )

    # 3. 폴백(Fallback) 전략: 결과가 없으면 재질 조건을 빼고 다시 검색
    if result_df.count() == 0:
        print(f"'{color} {fiber_composition} {category_name}'에 대한 결과 없음. 조건을 완화하여 재검색...")
        result_df = df.filter(
            (col("category") == category_id) &
            (col("color") == color)
        )

    # 4. 최종 후보 중에서 하나의 이미지만 랜덤으로 선택
    if result_df.count() > 0:
        final_row = result_df.orderBy(rand()).limit(1).first()
        if final_row:
            # Parquet에 저장된 원본 이미지 경로를 반환
            image_path = final_row["image_path"]
            print(f"선택된 이미지 원본 경로: {image_path}")
            return {"path": image_path, "category": category_name}

    print("대안 상품도 찾지 못했습니다.")
    return {"error": "No matching image found"}
