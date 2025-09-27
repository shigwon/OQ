from pyspark.sql import SparkSession, DataFrame
from pyspark.sql.functions import col, rand

# --- 상수 정의 ---
# HDFS 경로와 카테고리 맵을 상수로 정의하여 관리 용이성을 높입니다.
HDFS_PROCESSED_PATH = "hdfs://172.17.0.1:9000/user/ubuntu/processed_data"
CATEGORY_MAP = {
    "coat": 1, "jacket": 2, "jumper": 3, "cardigan": 4, "blouse": 5,
    "t-shirt": 6, "sweater": 7, "shirt": 8, "vest": 9,
    "onepiece(dress)": 10, "onepiece(jumpsuite)": 11, "bottom": 12
}

# --- 전역 변수: Spark 세션 및 캐시된 데이터프레임 ---
# 애플리케이션 전체에서 단 하나만 유지하기 위해 모듈 레벨에서 변수를 선언합니다.
_spark_session: SparkSession = None
_cached_clothes_df: DataFrame = None


def _initialize_spark_and_cache_data():
    """
    최초 호출 시에만 Spark 세션을 초기화하고 HDFS의 Parquet 데이터를 읽어 메모리에 캐시(Cache)합니다.
    """
    global _spark_session, _cached_clothes_df

    # 이미 초기화되었다면 아무 작업도 수행하지 않습니다.
    if _spark_session is not None:
        return

    print("INFO: Initializing Spark Session and Caching DataFrame for the first time...")
    _spark_session = SparkSession.builder.appName("ClothingFinderCachedSession").getOrCreate()

    # HDFS에서 데이터를 읽습니다.
    df = _spark_session.read.parquet(HDFS_PROCESSED_PATH)

    # DataFrame을 메모리에 캐시하여 이후의 읽기 속도를 비약적으로 향상시킵니다.
    _cached_clothes_df = df.cache()

    # .cache()는 지연 실행(Lazy Evaluation)되므로, .count() 같은 액션(Action)을
    # 실행하여 실제로 캐싱이 이루어지도록 합니다.
    _cached_clothes_df.count()
    print("INFO: DataFrame caching is complete.")


def _find_item_with_fallback(df, criteria):
    """
    다단계 폴백 전략을 사용하여 아이템을 검색합니다.
    (기존 코드와 동일하며, 수정할 필요가 없습니다.)
    """
    category_name = criteria.get('category')
    color = criteria.get('color')
    material = criteria.get('material')

    category_id = CATEGORY_MAP.get(category_name)
    if category_id is None:
        print(f"Warning: 잘못된 카테고리 이름입니다: {category_name}")
        return None

    df_category = df.filter(col("category") == category_id)
    if df_category.rdd.isEmpty():
        return None

    # 1순위: 모든 조건(카테고리 + 색상 + 재질)으로 검색
    result_df = df_category.filter(
        (col("color") == color) &
        (col("fiber_composition") == material)
    )
    if not result_df.rdd.isEmpty():
        return result_df.orderBy(rand()).limit(1).first()["image_path"]

    # 2순위: 재질 제외 (카테고리 + 색상)
    result_df = df_category.filter(col("color") == color)
    if not result_df.rdd.isEmpty():
        return result_df.orderBy(rand()).limit(1).first()["image_path"]

    # 3순위: 색상 제외 (카테고리 + 재질)
    result_df = df_category.filter(col("fiber_composition") == material)
    if not result_df.rdd.isEmpty():
        return result_df.orderBy(rand()).limit(1).first()["image_path"]

    # 4순위: 카테고리 내 랜덤 추천
    return df_category.orderBy(rand()).limit(1).first()["image_path"]


def find_outfit_set(top_criteria, bottom_criteria):
    """
    상의와 하의 조건을 받아, 메모리에 캐시된 데이터를 사용하여 옷 세트를 찾습니다.
    (api_server.py에서 호출되는 메인 함수)
    """
    try:
        # 매번 HDFS를 읽는 대신, 초기화 함수를 호출합니다.
        _initialize_spark_and_cache_data()

        # 이제 모든 검색은 메모리에 캐시된 _cached_clothes_df를 사용하므로 매우 빠릅니다.
        top_path = _find_item_with_fallback(_cached_clothes_df, top_criteria)
        bottom_path = _find_item_with_fallback(_cached_clothes_df, bottom_criteria)

        result = {}
        if top_path:
            result["top_image_path"] = top_path
        else:
            result["error"] = f"상의를 찾을 수 없거나 잘못된 카테고리({top_criteria.get('category')})입니다."

        if bottom_path:
            result["bottom_image_path"] = bottom_path
        else:
            error_msg = f"하의를 찾을 수 없거나 잘못된 카테고리({bottom_criteria.get('category')})입니다."
            if "error" in result:
                result["error"] += " " + error_msg
            else:
                result["error"] = error_msg

        return result

    except Exception as e:
        print(f"HDFS 데이터 처리 중 오류 발생: {e}")
        return {"error": f"HDFS 데이터를 처리하는 중 오류가 발생했습니다: {str(e)}"}