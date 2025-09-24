# 1. 필요한 라이브러리들을 가져옵니다.
import os
from flask import Flask, request, jsonify, send_file  # send_file을 추가합니다.
from pyspark.sql import SparkSession
from find_clothes import find_one_image

# 2. Flask 애플리케이션을 초기화합니다.
app = Flask(__name__)

# 3. Spark 세션을 담을 전역 변수를 None으로 선언합니다.
#    - 이렇게 하면 Gunicorn 워커가 시작될 때 즉시 Spark 세션을 만들지 않아
#      'Worker failed to boot' 오류를 방지할 수 있습니다.
spark_session = None

def get_spark_session():
    """
    Spark 세션을 가져오는 함수 (지연 초기화).
    - 전역 변수 spark_session이 비어있으면(첫 호출 시) 세션을 새로 생성합니다.
    - 이미 생성된 세션이 있다면, 기존 세션을 그대로 반환합니다.
    """
    global spark_session
    if spark_session is None:
        print("Initializing Spark Session for the first time...")
        spark_session = SparkSession.builder.appName("ClothingAPI_SparkSession_Gunicorn").getOrCreate()
        print("Spark Session Initialized.")
    return spark_session

# 4. EC2 서버에 실제 이미지들이 저장된 기본 폴더 경로를 설정합니다.
#    - 이 경로는 docker run 명령어의 -v 옵션으로 마운트되어야 합니다.
IMAGE_DIR = "/home/ubuntu/dataset/image"

# 5. '/find-clothing' API 엔드포인트를 정의합니다.
@app.route('/find-clothing', methods=['GET'])
def find_clothing_api():
    # URL 쿼리 파라미터로부터 요청 값을 받습니다.
    category_req = request.args.get('category')
    color_req = request.args.get('color')
    material_req = request.args.get('material')

    if not all([category_req, color_req, material_req]):
        return jsonify({"error": "필수 파라미터가 누락되었습니다. (category, color, material)"}), 400

    try:
        # 6. API가 호출될 때마다 이 함수를 통해 Spark 세션을 안전하게 얻습니다.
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

        # 7. (개선) 성공 결과를 처리하여 이미지 파일을 직접 전송합니다.
        hdfs_image_path = result_dict.get("path")
        category_found = result_dict.get("category")
        image_filename = os.path.basename(hdfs_image_path)

        # EC2 로컬의 최종 이미지 경로를 완성합니다.
        local_image_path = os.path.join(IMAGE_DIR, category_found, image_filename)

        # 파일이 실제로 존재하는지 확인 후 전송합니다.
        if not os.path.exists(local_image_path):
            return jsonify({"error": f"서버에서 이미지 파일을 찾을 수 없습니다: {local_image_path}"}), 404

        # ★★★ Base64 인코딩 대신, send_file을 사용해 이미지 파일을 직접 응답으로 보냅니다. ★★★
        # 이것이 훨씬 효율적이고 서버 부하가 적습니다.
        return send_file(local_image_path)

    except Exception as e:
        # Spark 세션 생성 실패를 포함한 모든 서버 내부 오류를 처리합니다.
        # 오류 발생 시 Docker 로그에 구체적인 에러 메시지가 남게 됩니다.
        print(f"An error occurred: {e}") # 디버깅을 위한 로그 출력
        return jsonify({"error": f"서버 내부 오류 발생: {str(e)}"}), 500

# 8. 이 파일을 직접 실행할 때만 Flask 개발 서버를 구동합니다. (로컬 테스트용)
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True, use_reloader=False)
