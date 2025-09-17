#!/usr/bin/env python3
"""
의류 데이터를 HDFS에 업로드하는 스크립트
로컬의 data 폴더에 있는 이미지와 JSON 메타데이터를 하둡으로 전송
"""

import os
import json
import shutil
from pathlib import Path
import subprocess
import sys
from typing import Dict, List
import logging

class ClothingDataUploader:
    """의류 데이터 HDFS 업로더"""

    def __init__(self, local_data_path: str, hadoop_user: str = "hadoop"):
        self.local_data_path = Path(local_data_path)
        self.hadoop_user = hadoop_user
        self.hdfs_base_path = "/clothing_data"
        self.logger = self._setup_logger()

    def _setup_logger(self):
        """로깅 설정"""
        logging.basicConfig(
            level=logging.INFO,
            format='%(asctime)s - %(levelname)s - %(message)s'
        )
        return logging.getLogger(__name__)

    def check_hadoop_services(self) -> bool:
        """하둡 서비스 상태 확인"""
        try:
            result = subprocess.run(['jps'], capture_output=True, text=True)
            services = result.stdout

            required_services = ['NameNode', 'DataNode']
            missing_services = []

            for service in required_services:
                if service not in services:
                    missing_services.append(service)

            if missing_services:
                self.logger.error(f"다음 하둡 서비스가 실행되지 않음: {missing_services}")
                self.logger.info("하둡 서비스를 시작해주세요: ./start-hadoop.sh")
                return False

            self.logger.info("✅ 하둡 서비스가 정상 실행 중입니다.")
            return True

        except Exception as e:
            self.logger.error(f"하둡 서비스 확인 실패: {e}")
            return False

    def prepare_data_structure(self) -> Dict[str, List[Path]]:
        """로컬 데이터 구조 분석 및 정리"""
        self.logger.info("📁 로컬 데이터 구조 분석 중...")

        data_structure = {
            'images': {
                '상의': [],
                '하의': [],
                '아우터': [],
                '신발': [],
                '악세서리': []
            },
            'metadata': {
                '상의': [],
                '하의': [],
                '아우터': [],
                '신발': [],
                '악세서리': []
            }
        }

        # 원천데이터 (이미지) 수집
        images_path = self.local_data_path / "01.원천데이터" / "상품"
        if images_path.exists():
            for category_dir in images_path.iterdir():
                if category_dir.is_dir():
                    category_name = category_dir.name
                    for subcategory_dir in category_dir.iterdir():
                        if subcategory_dir.is_dir():
                            for image_file in subcategory_dir.glob("*.jpg"):
                                data_structure['images'][category_name].append(image_file)

        # 라벨링데이터 (JSON) 수집
        labels_path = self.local_data_path / "02.라벨링데이터"
        if labels_path.exists():
            for category_dir in labels_path.iterdir():
                if category_dir.is_dir():
                    category_name = category_dir.name
                    for subcategory_dir in category_dir.iterdir():
                        if subcategory_dir.is_dir():
                            for json_file in subcategory_dir.glob("*.json"):
                                data_structure['metadata'][category_name].append(json_file)

        # 통계 출력
        for data_type in ['images', 'metadata']:
            total_files = sum(len(files) for files in data_structure[data_type].values())
            self.logger.info(f"📊 {data_type}: 총 {total_files}개 파일 발견")

        return data_structure

    def upload_to_hdfs(self, local_file: Path, hdfs_path: str) -> bool:
        """개별 파일을 HDFS에 업로드"""
        try:
            # HDFS 디렉토리가 없으면 생성
            hdfs_dir = os.path.dirname(hdfs_path)
            subprocess.run([
                'hdfs', 'dfs', '-mkdir', '-p', hdfs_dir
            ], check=True, capture_output=True)

            # 파일 업로드
            result = subprocess.run([
                'hdfs', 'dfs', '-put', '-f', str(local_file), hdfs_path
            ], capture_output=True, text=True)

            if result.returncode == 0:
                return True
            else:
                self.logger.error(f"HDFS 업로드 실패: {result.stderr}")
                return False

        except Exception as e:
            self.logger.error(f"파일 업로드 오류 ({local_file}): {e}")
            return False

    def batch_upload_images(self, images_data: Dict[str, List[Path]]) -> int:
        """이미지 파일 배치 업로드"""
        self.logger.info("🖼️ 이미지 파일 업로드 시작...")

        uploaded_count = 0
        total_count = sum(len(files) for files in images_data.values())

        for category, files in images_data.items():
            if not files:
                continue

            self.logger.info(f"📂 {category} 카테고리 업로드 중... ({len(files)}개 파일)")

            for i, image_file in enumerate(files):
                # HDFS 경로 생성: /clothing_data/images/카테고리/파일명
                hdfs_path = f"{self.hdfs_base_path}/images/{category}/{image_file.name}"

                if self.upload_to_hdfs(image_file, hdfs_path):
                    uploaded_count += 1

                # 진행률 표시
                if (i + 1) % 10 == 0 or i == len(files) - 1:
                    progress = (uploaded_count / total_count) * 100
                    self.logger.info(f"📈 진행률: {progress:.1f}% ({uploaded_count}/{total_count})")

        self.logger.info(f"✅ 이미지 업로드 완료: {uploaded_count}/{total_count}")
        return uploaded_count

    def batch_upload_metadata(self, metadata_data: Dict[str, List[Path]]) -> int:
        """메타데이터 파일 배치 업로드"""
        self.logger.info("📋 메타데이터 파일 업로드 시작...")

        uploaded_count = 0
        total_count = sum(len(files) for files in metadata_data.values())

        for category, files in metadata_data.items():
            if not files:
                continue

            self.logger.info(f"📂 {category} 메타데이터 업로드 중... ({len(files)}개 파일)")

            for i, json_file in enumerate(files):
                # HDFS 경로 생성: /clothing_data/metadata/카테고리/파일명
                hdfs_path = f"{self.hdfs_base_path}/metadata/{category}/{json_file.name}"

                if self.upload_to_hdfs(json_file, hdfs_path):
                    uploaded_count += 1

                # 진행률 표시
                if (i + 1) % 10 == 0 or i == len(files) - 1:
                    progress = (uploaded_count / total_count) * 100
                    self.logger.info(f"📈 진행률: {progress:.1f}% ({uploaded_count}/{total_count})")

        self.logger.info(f"✅ 메타데이터 업로드 완료: {uploaded_count}/{total_count}")
        return uploaded_count

    def create_spark_optimized_format(self):
        """Spark 최적화된 포맷으로 데이터 변환"""
        self.logger.info("⚡ Spark 최적화 데이터 생성 중...")

        spark_script = f"""
from pyspark.sql import SparkSession
from pyspark.sql.functions import col, regexp_extract, when
import json

# Spark 세션 시작
spark = SparkSession.builder.appName("ClothingDataProcessing").getOrCreate()

try:
    # JSON 메타데이터 읽기
    df = spark.read.json("{self.hdfs_base_path}/metadata/*/*.json")

    # 데이터 정규화 및 최적화
    processed_df = df.select(
        col("dataset.id").alias("item_id"),
        col("dataset.name").alias("item_name"),
        col("dataset.image_path").alias("original_image_path"),
        col("metadata.clothes.type").alias("category_code"),
        col("metadata.clothes.color").alias("color"),
        col("metadata.clothes.fiber_composition").alias("material"),
        col("metadata.clothes.season").alias("season"),
        col("metadata.model.gender").alias("gender"),
        col("metadata.model.age").alias("model_age"),
        col("metadata.model.usually_size").alias("size"),
        col("metadata.clothes").alias("full_metadata")
    ).filter(col("item_id").isNotNull())

    # 카테고리 정규화
    processed_df = processed_df.withColumn(
        "main_category",
        when(col("category_code").contains("top"), "상의")
        .when(col("category_code").contains("bottom"), "하의")
        .when(col("category_code").contains("outer"), "아우터")
        .when(col("category_code").contains("onepiece"), "하의")
        .otherwise("기타")
    ).withColumn(
        "sub_category",
        regexp_extract(col("category_code"), r"_\d+(\w+)", 1)
    )

    # 파티션별로 저장 (검색 성능 향상)
    processed_df.write.mode("overwrite").partitionBy("main_category", "season").parquet(
        "{self.hdfs_base_path}/processed/clothing_optimized"
    )

    print("✅ Spark 데이터 처리 완료!")

    # 통계 정보 출력
    total_count = processed_df.count()
    category_stats = processed_df.groupBy("main_category").count().collect()

    print(f"📊 총 아이템 수: {{total_count}}")
    for stat in category_stats:
        print(f"   - {{stat.main_category}}: {{stat.count}}개")

except Exception as e:
    print(f"❌ 데이터 처리 오류: {{e}}")
finally:
    spark.stop()
"""

        # 임시 스크립트 파일 생성 및 실행
        script_path = "/tmp/process_clothing_data.py"
        with open(script_path, 'w', encoding='utf-8') as f:
            f.write(spark_script)

        try:
            # Spark 작업 실행
            result = subprocess.run([
                'spark-submit', '--master', 'local[*]', script_path
            ], capture_output=True, text=True, timeout=300)

            if result.returncode == 0:
                self.logger.info("✅ Spark 데이터 처리 완료!")
                self.logger.info(result.stdout)
            else:
                self.logger.error(f"❌ Spark 데이터 처리 실패: {result.stderr}")

        except subprocess.TimeoutExpired:
            self.logger.error("⏰ Spark 작업 타임아웃 (5분)")
        except Exception as e:
            self.logger.error(f"Spark 실행 오류: {e}")
        finally:
            # 임시 파일 삭제
            if os.path.exists(script_path):
                os.remove(script_path)

    def verify_upload(self) -> Dict[str, int]:
        """업로드 결과 검증"""
        self.logger.info("🔍 업로드 결과 검증 중...")

        verification_results = {}

        try:
            # HDFS 파일 수 확인
            for data_type in ['images', 'metadata']:
                result = subprocess.run([
                    'hdfs', 'dfs', '-count', f"{self.hdfs_base_path}/{data_type}"
                ], capture_output=True, text=True)

                if result.returncode == 0:
                    # 출력 파싱: [DIR_COUNT FILE_COUNT CONTENT_SIZE PATH]
                    parts = result.stdout.strip().split()
                    if len(parts) >= 2:
                        file_count = int(parts[1])
                        verification_results[data_type] = file_count
                        self.logger.info(f"📊 HDFS {data_type}: {file_count}개 파일 확인")

            return verification_results

        except Exception as e:
            self.logger.error(f"검증 실패: {e}")
            return {}

    def run_full_upload(self):
        """전체 업로드 프로세스 실행"""
        self.logger.info("🚀 의류 데이터 HDFS 업로드 시작!")

        # 1. 하둡 서비스 상태 확인
        if not self.check_hadoop_services():
            sys.exit(1)

        # 2. 로컬 데이터 구조 분석
        data_structure = self.prepare_data_structure()

        # 3. 이미지 업로드
        image_count = self.batch_upload_images(data_structure['images'])

        # 4. 메타데이터 업로드
        metadata_count = self.batch_upload_metadata(data_structure['metadata'])

        # 5. Spark 최적화 데이터 생성
        self.create_spark_optimized_format()

        # 6. 업로드 결과 검증
        verification = self.verify_upload()

        # 7. 최종 결과 보고
        self.logger.info("🎉 업로드 완료!")
        self.logger.info(f"📊 최종 통계:")
        self.logger.info(f"   - 이미지: {image_count}개")
        self.logger.info(f"   - 메타데이터: {metadata_count}개")
        self.logger.info(f"   - HDFS 검증: {verification}")

        self.logger.info("🌐 HDFS 웹 UI에서 확인: http://localhost:9870/explorer.html#/clothing_data")

def main():
    """메인 실행 함수"""
    if len(sys.argv) != 2:
        print("사용법: python3 data_upload_script.py <로컬_데이터_경로>")
        print("예시: python3 data_upload_script.py /path/to/S13P21C202/data")
        sys.exit(1)

    local_data_path = sys.argv[1]

    if not os.path.exists(local_data_path):
        print(f"❌ 데이터 경로가 존재하지 않습니다: {local_data_path}")
        sys.exit(1)

    uploader = ClothingDataUploader(local_data_path)
    uploader.run_full_upload()

if __name__ == "__main__":
    main()