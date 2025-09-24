# 1. 필요한 라이브러리들을 가져옵니다.
import os
import findspark

# 2. Spark를 사용하기 전에 초기화합니다.
# 이 코드가 pyspark 라이브러리에게 EC2에 마운트된 Spark의 위치를 명확히 알려줍니다.
# Dockerfile에 설정된 SPARK_HOME 환경 변수를 참조하여 자동으로 경로를 설정합니다.
findspark.init()

from flask import Flask, request, jsonify, send_file
from pyspark.sql import SparkSession
from find_clothes import find_one_image

# 3. Flask 애플리케이션을 초기화합니다.
app = Flask(__name__)

# Spark 세션을 담을 전역 변수를 None으로 선언합니다.
spark_session = None

def get_spark_session():
    """
    Spark 세션을 가져오는 함수 (지연 초기화).
    """
    global spark_session
    if spark_session is None:
        print("Initializing Spark Session for the first time...")
        # .config()를 사용하여 드라이버 메모리를 512MB로 제한
        spark_session = SparkSession.builder \
            .appName("ClothingAPI_SparkSession_Gunicorn") \
            .config("spark.driver.memory", "512m") \
            .getOrCreate()
        print("Spark Session Initialized.")
    return spark_session

# EC2 서버에 실제 이미지들이 저장된 기본 폴더 경로를 설정합니다.
IMAGE_DIR = "/home/ubuntu/dataset/image"

# '/find-clothing' API 엔드포인트를 정의합니다.
@app.route('/find-clothing', methods=['GET'])
def find_clothing_api():
    # URL 쿼리 파라미터로부터 요청 값을 받습니다.
    category_req = request.args.get('category')
    color_req = request.args.get('color')
    material_req = request.args.get('material')

    if not all([category_req, color_req, material_req]):
        return jsonify({"error": "필수 파라미터가 누락되었습니다. (category, color, material)"}), 400

    try:
        # API가 호출될 때마다 이 함수를 통해 Spark 세션을 안전하게 얻습니다.
        spark = get_spark_session()

        # HDFS에서 이미지 정보를 검색합니다.
        result_dict = find_one_image(
            spark=spark,
            category_name=category_req,
            color=color_req,
            fiber_composition=material_req
        )

        if "error" in result_dict:
            return jsonify(result_dict), 404

        # 성공 결과를 처리하여 이미지 파일을 직접 전송합니다.
        hdfs_image_path = result_dict.get("path")
        category_found = result_dict.get("category")
        image_filename = os.path.basename(hdfs_image_path)

        local_image_path = os.path.join(IMAGE_DIR, category_found, image_filename)

        if not os.path.exists(local_image_path):
            return jsonify({"error": f"서버에서 이미지 파일을 찾을 수 없습니다: {local_image_path}"}), 404

        return send_file(local_image_path)

    except Exception as e:
        # 오류 발생 시 Docker 로그에 구체적인 에러 메시지가 남게 됩니다.
        print(f"An error occurred: {e}")
        return jsonify({"error": f"서버 내부 오류 발생: {str(e)}"}), 500

# 이 파일을 직접 실행할 때만 Flask 개발 서버를 구동합니다. (로컬 테스트용)
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True, use_reloader=False)

