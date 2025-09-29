from pyspark.sql import SparkSession
from pyspark.sql.functions import col

def main():
    # 1. Spark 세션 초기화
    spark = SparkSession.builder \
        .appName("ClothingDataPreprocessing_EC2") \
        .getOrCreate()

    # HDFS에 압축 해제된 JSON 파일들이 저장될 경로
    # /user/ubuntu/jsons/ 아래에 카테고리별 폴더가 있는 구조
    input_path = "hdfs:///user/ubuntu/jsons/*/*.json"

    # 처리된 Parquet 데이터를 저장할 경로
    output_path = "hdfs:///user/ubuntu/processed_data"

    # 2. HDFS에서 11만 건의 JSON 데이터 로드
    print(f"데이터 로딩 시작: {input_path}")
    raw_df = spark.read.json(input_path, multiLine=True)

    # 3. "annotation" 컬럼 삭제
    processed_df = raw_df.drop("annotation")
    print("'annotation' 컬럼 삭제 완료")

    # 4. "metadata.model.type"이 'front'인 데이터만 필터링
    front_df = processed_df.filter(col("`metadata.model`.`metadata.model.type`") == "front")
    print("'front' 데이터 필터링 완료")

    # 5. 최종 데이터프레임에 필요한 컬럼들을 상위 레벨로 추출
    final_df = front_df.withColumn("image_path", col("dataset.`dataset.image_path`")) \
                       .withColumn("category", col("dataset.`dataset.category`")) \
                       .withColumn("color", col("`metadata.clothes`.`metadata.clothes.color`")) \
                       .withColumn("fiber_composition", col("`metadata.clothes`.`metadata.clothes.fiber_composition`"))
    print("분석에 필요한 주요 컬럼 생성 완료")

    # 6. 최종적으로 필요한 컬럼만 선택하여 저장 (용량 최적화)
    # 기존의 중첩된 데이터는 더 이상 필요 없으므로 제거합니다.
    output_df = final_df.select("image_path", "category", "color", "fiber_composition")
    print("최종 저장할 컬럼 선택 완료")

    # 7. Parquet 형식으로 HDFS에 저장
    print(f"데이터 저장 시작: {output_path}")
    output_df.write \
        .mode("overwrite") \
        .parquet(output_path)

    print("모든 처리 및 저장이 완료되었습니다.")

    # Spark 세션 종료
    spark.stop()

if __name__ == "__main__":
    main()
