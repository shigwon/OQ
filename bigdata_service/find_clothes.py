from pyspark.sql.functions import col, rand

# 카테고리 이름을 데이터프레임에 저장된 ID로 변환하기 위한 맵
CATEGORY_MAP = {
    "coat": 1, "jacket": 2, "jumper": 3, "cardigan": 4, "blouse": 5,
    "t-shirt": 6, "sweater": 7, "shirt": 8, "vest": 9,
    "onepiece(dress)": 10, "onepiece(jumpsuite)": 11, "bottom": 12
}

def find_one_image(spark, category_name, color, fiber_composition):
    """
    HDFS에 미리 처리된 Parquet 데이터를 검색하여 조건에 맞는 이미지 경로를 반환합니다.
    - 1차: 모든 조건으로 검색
    - 2차(1차 실패 시): 재질 조건을 제외하고 재검색
    - 최종: 결과 중에서 랜덤으로 하나를 선택
    """
    # 1. Parquet 데이터를 불러옵니다.
    # EC2 서버와 컨테이너가 host 네트워크를 공유하므로 localhost로 HDFS에 접근합니다.
    processed_path = "hdfs://host.docker.internal:9000/user/ubuntu/processed_data"

    try:
        df = spark.read.parquet(processed_path)

        # 2. 요청된 카테고리 이름을 숫자 ID로 변환합니다.
        category_id = CATEGORY_MAP.get(category_name)
        if category_id is None:
            return {"error": f"잘못된 카테고리 이름입니다: {category_name}"}

        # 3. 사용자가 요청한 모든 조건으로 필터링합니다.
        result_df = df.filter(
            (col("category") == category_id) &
            (col("color") == color) &
            (col("fiber_composition") == fiber_composition)
        )

        # 4. 폴백(Fallback) 전략: 1차 검색 결과가 없으면 재질 조건을 빼고 다시 검색합니다.
        if result_df.count() == 0:
            print(f"'{color} {fiber_composition} {category_name}'에 대한 결과 없음. 조건을 완화하여 재검색...")
            result_df = df.filter(
                (col("category") == category_id) &
                (col("color") == color)
            )

        # 5. 최종 후보 중에서 하나의 이미지만 랜덤으로 선택합니다.
        if result_df.count() > 0:
            # orderBy(rand())를 통해 랜덤 정렬 후 첫 번째 아이템을 가져옵니다.
            final_row = result_df.orderBy(rand()).limit(1).first()
            if final_row:
                # Parquet에 저장된 원본 이미지 경로('image_path')를 반환합니다.
                image_path = final_row["image_path"]
                print(f"선택된 이미지 원본 경로: {image_path}")
                # API 서버가 사용할 수 있도록 path와 category 원본 이름을 함께 반환합니다.
                return {"path": image_path, "category": category_name}

        # 6. 재검색까지 실패한 경우, 최종적으로 결과 없음을 반환합니다.
        print("대안 상품도 찾지 못했습니다.")
        return {"error": "조건에 맞는 이미지를 찾을 수 없습니다."}

    except Exception as e:
        # Parquet 파일을 읽거나 Spark 작업 중 에러가 발생한 경우
        print(f"HDFS 데이터 처리 중 오류 발생: {e}")
        return {"error": f"HDFS 데이터를 처리하는 중 오류가 발생했습니다: {str(e)}"}

