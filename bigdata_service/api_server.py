# 1. 필요한 라이브러리들을 가져옵니다.
import os
import findspark

# 2. Spark를 사용하기 전에 초기화합니다.
findspark.init()

from flask import Flask, request, jsonify
from pyspark.sql import SparkSession
# find_clothes.py에서 새로운 함수를 가져올 것이므로 수정합니다.
from find_clothes import find_outfit_set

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
        spark_session = SparkSession.builder \
            .appName("ClothingAPI_SparkSession_Gunicorn") \
            .config("spark.driver.memory", "512m") \
            .getOrCreate()
        print("Spark Session Initialized.")
    return spark_session

# API 엔드포인트: 여러 옷 세트 검색
@app.route('/find-outfits', methods=['POST'])
def find_outfits_api():
    """
    JSON 요청을 받아 여러 옷 세트를 검색하고,
    각 세트에 대한 이미지 경로를 JSON으로 반환합니다.
    """
    # 1. POST 요청의 본문(body)에서 JSON 데이터를 파싱합니다.
    try:
        request_data = request.get_json()
        if not request_data or 'outfit-sets' not in request_data:
            return jsonify({"error": "요청 본문에 'outfit-sets' 키가 포함된 JSON이 필요합니다."}), 400
    except Exception as e:
        return jsonify({"error": f"JSON 파싱 실패: {str(e)}"}), 400

    results = []
    outfit_sets = request_data['outfit-sets']

    try:
        # 2. API가 호출될 때 Spark 세션을 안전하게 얻습니다.
        spark = get_spark_session()

        # 3. 요청된 각 세트를 순회하며 옷을 찾습니다.
        for outfit_set in outfit_sets:
            set_index = outfit_set.get('set-index')
            top_criteria = outfit_set.get('top')
            bottom_criteria = outfit_set.get('bottom')

            # 필수 데이터가 없는 경우, 해당 세트는 건너뜁니다.
            if not all([set_index, top_criteria, bottom_criteria]):
                continue

            # 4. find_clothes.py에 새로 만들 find_outfit_set 함수 호출
            # 이 함수는 상의와 하의 이미지 경로를 담은 딕셔너리를 반환해야 합니다.
            found_paths = find_outfit_set(
                spark=spark,
                top_criteria=top_criteria,
                bottom_criteria=bottom_criteria
            )

            # 결과에 set-index와 찾은 경로를 함께 추가합니다.
            if "error" not in found_paths:
                results.append({
                    "set-index": set_index,
                    "top_image_path": found_paths.get("top_image_path"),
                    "bottom_image_path": found_paths.get("bottom_image_path")
                })
            else:
                # 검색 중 에러가 발생한 경우
                results.append({
                    "set-index": set_index,
                    "error": found_paths.get("error")
                })

        # 5. 최종적으로 찾은 모든 세트 정보를 JSON으로 반환합니다.
        return jsonify({"outfit-results": results})

    except Exception as e:
        print(f"An error occurred: {e}")
        return jsonify({"error": f"서버 내부 오류 발생: {str(e)}"}), 500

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

# 이 파일을 직접 실행할 때만 Flask 개발 서버를 구동합니다.
if __name__ == '__main__':
    # use_reloader=False는 Spark 컨텍스트가 두 번 생성되는 것을 방지합니다.
    app.run(host='0.0.0.0', port=5000, debug=True, use_reloader=False)

