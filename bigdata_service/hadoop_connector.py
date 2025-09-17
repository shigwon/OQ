import requests
import json
import logging
from typing import List, Dict, Optional
from dataclasses import dataclass
from pyspark.sql import SparkSession
from pyspark.sql.functions import col, explode, regexp_extract
import boto3

@dataclass
class ClothingItem:
    """의류 아이템 데이터 클래스"""
    item_id: str
    category: str
    subcategory: str
    color: str
    material: str
    season: str
    gender: str
    image_url: str
    metadata: Dict

class HadoopClothingConnector:
    """하둡 클러스터와 의류 데이터 연동을 위한 커넥터"""

    def __init__(self, hadoop_cluster_url: str, spark_master: str = None):
        self.hadoop_url = hadoop_cluster_url
        self.spark_master = spark_master or f"spark://{hadoop_cluster_url}:7077"
        self.spark = None
        self.logger = self._setup_logger()

    def _setup_logger(self):
        """로깅 설정"""
        logging.basicConfig(level=logging.INFO)
        return logging.getLogger(__name__)

    def initialize_spark(self):
        """Spark 세션 초기화"""
        try:
            self.spark = SparkSession.builder \
                .appName("ClothingRecommendationSystem") \
                .master(self.spark_master) \
                .config("spark.sql.adaptive.enabled", "true") \
                .config("spark.sql.adaptive.coalescePartitions.enabled", "true") \
                .getOrCreate()

            self.logger.info("Spark 세션이 성공적으로 초기화되었습니다.")
            return True
        except Exception as e:
            self.logger.error(f"Spark 초기화 실패: {e}")
            return False

    def upload_data_to_hdfs(self, local_data_path: str, hdfs_path: str):
        """로컬 데이터를 HDFS에 업로드"""
        try:
            # WebHDFS REST API를 사용한 파일 업로드
            upload_url = f"http://{self.hadoop_url}:9870/webhdfs/v1{hdfs_path}?op=CREATE&overwrite=true"

            with open(local_data_path, 'rb') as file:
                response = requests.put(upload_url, data=file)
                response.raise_for_status()

            self.logger.info(f"데이터가 HDFS에 성공적으로 업로드되었습니다: {hdfs_path}")
            return True
        except Exception as e:
            self.logger.error(f"HDFS 업로드 실패: {e}")
            return False

    def process_clothing_metadata(self, hdfs_json_path: str):
        """HDFS의 JSON 메타데이터를 Spark로 처리"""
        try:
            if not self.spark:
                if not self.initialize_spark():
                    return None

            # JSON 파일들 읽기
            df = self.spark.read.json(hdfs_json_path)

            # 의류 메타데이터 추출 및 정규화
            clothing_df = df.select(
                col("dataset.id").alias("item_id"),
                col("dataset.name").alias("item_name"),
                col("dataset.image_path").alias("image_path"),
                col("metadata.clothes.type").alias("category"),
                col("metadata.clothes.color").alias("color"),
                col("metadata.clothes.fiber_composition").alias("material"),
                col("metadata.clothes.season").alias("season"),
                col("metadata.model.gender").alias("gender"),
                col("metadata.clothes").alias("full_metadata")
            )

            # 카테고리 정규화 (예: "02top_02t-shirt" -> "상의", "티셔츠")
            clothing_df = clothing_df.withColumn(
                "main_category",
                regexp_extract(col("category"), r"(\d+)(\w+)", 2)
            ).withColumn(
                "sub_category",
                regexp_extract(col("category"), r"_(\d+)(\w+)", 2)
            )

            return clothing_df
        except Exception as e:
            self.logger.error(f"메타데이터 처리 실패: {e}")
            return None

    def search_clothes_by_criteria(self, criteria: Dict[str, str]) -> List[ClothingItem]:
        """검색 조건에 맞는 의류 아이템 검색"""
        try:
            # Spark DataFrame에서 조건 검색
            hdfs_path = "/clothing_data/metadata/*.json"
            df = self.process_clothing_metadata(hdfs_path)

            if df is None:
                return []

            # 검색 조건 적용
            filtered_df = df

            if criteria.get('category'):
                filtered_df = filtered_df.filter(
                    col("main_category").contains(criteria['category'])
                )

            if criteria.get('color'):
                filtered_df = filtered_df.filter(
                    col("color").ilike(f"%{criteria['color']}%")
                )

            if criteria.get('season'):
                filtered_df = filtered_df.filter(
                    col("season") == criteria['season']
                )

            if criteria.get('gender'):
                gender_map = {'남성': 'MALE', '여성': 'FEMALE'}
                target_gender = gender_map.get(criteria['gender'], criteria['gender'])
                filtered_df = filtered_df.filter(
                    col("gender") == target_gender
                )

            # 결과 수집 및 변환
            results = filtered_df.limit(50).collect()  # 성능을 위해 50개로 제한

            clothing_items = []
            for row in results:
                item = ClothingItem(
                    item_id=str(row.item_id),
                    category=row.main_category or "기타",
                    subcategory=row.sub_category or "",
                    color=row.color or "알 수 없음",
                    material=row.material or "혼합",
                    season=row.season or "사계절",
                    gender=row.gender or "UNISEX",
                    image_url=self._convert_to_image_url(row.image_path),
                    metadata=row.full_metadata.asDict() if row.full_metadata else {}
                )
                clothing_items.append(item)

            self.logger.info(f"검색 완료: {len(clothing_items)}개 아이템 발견")
            return clothing_items

        except Exception as e:
            self.logger.error(f"의류 검색 실패: {e}")
            return []

    def _convert_to_image_url(self, hdfs_path: str) -> str:
        """HDFS 경로를 웹 접근 가능한 URL로 변환"""
        if not hdfs_path:
            return ""

        # HDFS WebHDFS API를 통한 이미지 접근 URL 생성
        clean_path = hdfs_path.replace("./", "/clothing_data/")
        return f"http://{self.hadoop_url}:9870/webhdfs/v1{clean_path}?op=OPEN"

    def get_recommendations_for_tpo(self, tpo_info: Dict, user_preferences: Dict) -> List[ClothingItem]:
        """TPO 정보를 기반으로 의류 추천"""
        try:
            # TPO를 검색 조건으로 변환
            criteria = {}

            # 계절 매핑
            season_map = {
                '봄': 'spring',
                '여름': 'summer',
                '가을': 'autumn',
                '겨울': 'winter'
            }

            # 상황별 카테고리 매핑
            occasion_category_map = {
                '데이트': ['blouse', 'shirt', 'dress'],
                '회사': ['shirt', 'blouse', 'jacket'],
                '캐주얼': ['t-shirt', 'jeans', 'sweater'],
                '운동': ['t-shirt', 'sportswear'],
                '파티': ['dress', 'formal']
            }

            # 사용자 선호도 적용
            if user_preferences.get('colors'):
                criteria['color'] = user_preferences['colors'][0]  # 첫 번째 선호 색상

            if user_preferences.get('gender'):
                criteria['gender'] = user_preferences['gender']

            # TPO 기반 카테고리 선택
            occasion = tpo_info.get('occasion', '')
            for key, categories in occasion_category_map.items():
                if key in occasion:
                    criteria['category'] = categories[0]  # 첫 번째 매칭 카테고리
                    break

            # 현재 계절 적용 (기본값)
            import datetime
            current_month = datetime.datetime.now().month
            if current_month in [3, 4, 5]:
                criteria['season'] = 'spring'
            elif current_month in [6, 7, 8]:
                criteria['season'] = 'summer'
            elif current_month in [9, 10, 11]:
                criteria['season'] = 'autumn'
            else:
                criteria['season'] = 'winter'

            return self.search_clothes_by_criteria(criteria)

        except Exception as e:
            self.logger.error(f"TPO 기반 추천 실패: {e}")
            return []

    def close(self):
        """리소스 정리"""
        if self.spark:
            self.spark.stop()
            self.logger.info("Spark 세션이 종료되었습니다.")

class ClothingDataAPI:
    """의류 데이터 API 서비스"""

    def __init__(self, hadoop_connector: HadoopClothingConnector):
        self.connector = hadoop_connector

    def get_clothing_recommendations(self, request_data: Dict) -> Dict:
        """의류 추천 API 엔드포인트"""
        try:
            tpo_info = request_data.get('tpo_info', {})
            user_preferences = request_data.get('user_preferences', {})

            # 하둡에서 추천 데이터 가져오기
            recommendations = self.connector.get_recommendations_for_tpo(
                tpo_info, user_preferences
            )

            # 응답 데이터 구성
            response_data = {
                'success': True,
                'recommendations': [
                    {
                        'title': f"{item.color} {item.subcategory or item.category}",
                        'description': f"{item.season} 시즌 {item.gender} 의류",
                        'items': [
                            {
                                'category': '상의' if 'top' in item.category.lower() else '하의',
                                'item': item.subcategory or item.category,
                                'color': item.color,
                                'material': item.material.replace(',', ', ') if item.material else '혼합',
                                'image_url': item.image_url
                            }
                        ],
                        'styling_tips': self._generate_styling_tips(item),
                        'tpo_reason': self._generate_tpo_reason(item, tpo_info)
                    }
                    for item in recommendations[:5]  # 최대 5개 추천
                ],
                'total_items': len(recommendations)
            }

            return response_data

        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'recommendations': []
            }

    def _generate_styling_tips(self, item: ClothingItem) -> str:
        """스타일링 팁 생성"""
        tips = []

        if 'cotton' in item.material.lower():
            tips.append("면 소재로 편안하고 통기성이 좋습니다.")

        if 'black' in item.color.lower():
            tips.append("블랙 컬러로 다양한 아이템과 매치하기 좋습니다.")

        if item.season == 'winter':
            tips.append("겨울 시즌에 적합한 보온성을 제공합니다.")

        return " ".join(tips) if tips else "기본적인 코디에 잘 어울리는 아이템입니다."

    def _generate_tpo_reason(self, item: ClothingItem, tpo_info: Dict) -> str:
        """TPO 적합성 이유 생성"""
        occasion = tpo_info.get('occasion', '')
        place = tpo_info.get('place', '')

        if '데이트' in occasion:
            return "데이트 상황에 어울리는 세련된 스타일입니다."
        elif '회사' in occasion or '미팅' in occasion:
            return "비즈니스 환경에 적합한 정중한 느낌의 아이템입니다."
        elif '캐주얼' in occasion:
            return "편안한 일상 생활에 완벽한 캐주얼 스타일입니다."

        return "다양한 상황에 무난하게 어울리는 베이직 아이템입니다."

# 사용 예시
if __name__ == "__main__":
    # 하둡 클러스터 연결
    hadoop_url = "your-hadoop-ec2-ip"  # 실제 하둡 EC2 IP
    connector = HadoopClothingConnector(hadoop_url)

    # Spark 초기화
    if connector.initialize_spark():
        # 데이터 API 서비스 생성
        api_service = ClothingDataAPI(connector)

        # 테스트 요청
        test_request = {
            'tpo_info': {
                'time': '저녁',
                'place': '레스토랑',
                'occasion': '데이트'
            },
            'user_preferences': {
                'colors': ['black', 'white'],
                'gender': '여성'
            }
        }

        # 추천 결과 가져오기
        result = api_service.get_clothing_recommendations(test_request)
        print(json.dumps(result, ensure_ascii=False, indent=2))

        # 리소스 정리
        connector.close()