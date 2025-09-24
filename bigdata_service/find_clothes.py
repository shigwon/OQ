from pyspark.sql.functions import col, rand, lit
from functools import reduce
from pyspark.sql import DataFrame

# 카테고리 이름과 Parquet에 저장된 ID를 매핑하는 딕셔너리
CATEGORY_MAP = {
    "coat": 1, "jacket": 2, "jumper": 3, "cardigan": 4, "blouse": 5,
    "t-shirt": 6, "sweater": 7, "shirt": 8, "vest": 9,
    "onepiece(dress)": 10, "onepiece(jumpsuite)": 11, "bottom": 12
}

def find_multiple_images(spark, requests_list):
    """
    여러 옷 요청 리스트를 받아, 한 번의 Spark Job으로 모든 결과를 찾아 반환
    이 함수는 API 서버로부터 옷에 대한 여러 조건이 담긴 리스트를 인자로 받음

    :param spark: API 서버에서 생성된 SparkSession 객체
    :param requests_list: 각 요소가 옷의 조건을 담은 딕셔너리인 리스트
                          예: [{'category': 't-shirt', 'color': 'White', 'material': 'Cotton'}, ...]
    :return: Spark Row 객체들의 리스트. 각 Row는 찾은 옷의 정보와 원래 요청의 인덱스를 포함
    """
    # 1. HDFS의 Parquet 데이터를 한번만 불러와 DataFrame으로 만듭니다.
    processed_path = "hdfs:///user/ubuntu/processed_data"
    df = spark.read.parquet(processed_path)

    # 2. 각 옷 요청에 대한 DataFrame 조각들을 담을 리스트를 준비합니다.
    df_pieces = []

    # 3. 요청 리스트를 순회하며 각 조건에 맞는 DataFrame을 생성합니다.
    # enumerate를 사용해 각 요청의 원래 순서(인덱스)를 추적합니다.
    for i, req in enumerate(requests_list):
        category_name = req.get("category")
        color = req.get("color")
        fiber_composition = req.get("material")

        category_id = CATEGORY_MAP.get(category_name)
        if category_id is None:
            print(f"경고: 유효하지 않은 카테고리 '{category_name}' 요청은 건너뜁니다.")
            continue  # 유효하지 않은 카테고리는 건너뜁니다.

        # 4. 사용자가 요청한 모든 조건으로 필터링합니다.
        result_df = df.filter(
            (col("category") == category_id) &
            (col("color") == color) &
            (col("fiber_composition") == fiber_composition)
        )

        # 5. 폴백(Fallback) 전략: 결과가 없으면 재질 조건을 제외하고 다시 검색합니다.
        if result_df.count() == 0:
            result_df = df.filter(
                (col("category") == category_id) & (col("color") == color)
            )

        # 6. 최종 후보군이 있을 경우에만 처리합니다.
        if result_df.count() > 0:
            # 후보 중에서 랜덤으로 하나를 선택하고,
            # 'request_id' 컬럼을 추가하여 이 결과가 어떤 요청(i)에 대한 것인지 식별자를 남깁니다.
            piece = result_df.orderBy(rand()).limit(1).withColumn("request_id", lit(i))
            df_pieces.append(piece)

    # 7. 결과 DataFrame 조각이 하나라도 있을 경우, 모든 조각들을 하나로 합칩니다.
    if not df_pieces:
        return []  # 찾은 결과가 아무것도 없으면 빈 리스트를 반환합니다.

    # reduce와 unionAll을 사용해 리스트에 담긴 모든 DataFrame 조각들을 효율적으로 결합합니다.
    final_df = reduce(DataFrame.unionAll, df_pieces)

    # 8. 단 한번의 collect() 액션으로 모든 결과를 Spark 클러스터에서 가져옵니다.
    # 이 시점에 실제 Spark 연산이 실행됩니다.
    return final_df.collect()