# 1. 필요한 라이브러리들을 가져옵니다.
import os
import base64
import findspark
import json

# 2. Spark를 사용하기 전에 초기화합니다.
findspark.init()

# 💡 jsonify 대신 Response 객체를 직접 사용합니다.
from flask import Flask, request, Response
from pyspark.sql import SparkSession
from find_clothes import find_outfit_set

# 3. Flask 애플리케이션을 초기화합니다.
app = Flask(__name__)

# 4. Spark 세션을 담을 전역 변수와 이미지 기본 경로를 설정합니다.
spark_session = None
IMAGE_DIR = "/home/ubuntu/dataset/image"

def get_spark_session():
    """
    Spark 세션을 가져오는 함수 (지연 초기화).
    """
    global spark_session
    if spark_session is None:
        print("Initializing Spark Session for the first time...")
        spark_session = SparkSession.builder \
            .appName("ClothingAPI_SparkSession_Gunicorn") \
            .config("driver.memory", "512m") \
            .getOrCreate()
        print("Spark Session Initialized.")
    return spark_session

def encode_image_to_base64(criteria, hdfs_path):
    """
    이미지 경로를 받아 base64 인코딩된 문자열과 파일명을 반환합니다.
    """
    try:
        image_filename = os.path.basename(hdfs_path)
        category = criteria.get('category')
        if not category:
            return {"error": "요청 데이터에 'category' 정보가 없습니다."}

        local_image_path = os.path.join(IMAGE_DIR, category, image_filename)

        if not os.path.exists(local_image_path):
            return {"error": f"서버에서 이미지 파일을 찾을 수 없습니다: {local_image_path}"}

        with open(local_image_path, "rb") as image_file:
            encoded_string = base64.b64encode(image_file.read()).decode('utf-8')

        return {
            "filename": image_filename,
            "image_base64": encoded_string
        }
    except Exception as e:
        print(f"이미지 처리 오류 ({hdfs_path}): {e}")
        return {"error": "이미지를 처리하는 중 오류가 발생했습니다."}


@app.route('/find-outfits', methods=['POST'])
def find_outfits_api():
    """
    JSON 요청을 받아 여러 옷 세트를 검색하고,
    각 세트의 파일명과 base64 인코딩된 이미지를 JSON으로 반환합니다.
    """
    try:
        request_data = request.get_json()
        if not request_data or 'outfit-sets' not in request_data:
            error_payload = json.dumps({"error": "요청 본문에 'outfit-sets' 키가 포함된 JSON이 필요합니다."})
            return Response(error_payload, status=400, mimetype='application/json')
    except Exception as e:
        error_payload = json.dumps({"error": f"JSON 파싱 실패: {str(e)}"})
        return Response(error_payload, status=400, mimetype='application/json')

    results = []
    outfit_sets_requests = request_data['outfit-sets']

    try:
        spark = get_spark_session()

        for outfit_set in outfit_sets_requests:
            set_index = outfit_set.get('set-index')
            top_criteria = outfit_set.get('top')
            bottom_criteria = outfit_set.get('bottom')

            if not all([set_index, top_criteria, bottom_criteria]):
                continue

            found_paths = find_outfit_set(
                spark=spark,
                top_criteria=top_criteria,
                bottom_criteria=bottom_criteria
            )

            top_data = {}
            top_path = found_paths.get("top_image_path")
            if top_path:
                top_data = encode_image_to_base64(top_criteria, top_path)
            else:
                top_data = {"error": "조건에 맞는 상의를 찾을 수 없습니다."}

            bottom_data = {}
            bottom_path = found_paths.get("bottom_image_path")
            if bottom_path:
                bottom_data = encode_image_to_base64(bottom_criteria, bottom_path)
            else:
                if "error" in found_paths and "하의" in found_paths.get("error", ""):
                    bottom_data = {"error": found_paths["error"]}
                else:
                    bottom_data = {"error": "조건에 맞는 하의를 찾을 수 없습니다."}

            ordered_set_result = {
                "set-index": set_index,
                "top": top_data,
                "bottom": bottom_data
            }

            if "error" in found_paths and "상의" in found_paths.get("error", "") and "하의" in found_paths.get("error", ""):
                ordered_set_result = {"set-index": set_index, "error": found_paths["error"]}

            results.append(ordered_set_result)

        # jsonify 대신 Response와 json.dumps를 사용합니다.
        final_payload = {"outfit-sets-results": results}
        # sort_keys=False를 명시하여 딕셔너리 생성 순서를 보장합니다.
        json_string = json.dumps(final_payload, ensure_ascii=False, indent=None)

        return Response(json_string, mimetype='application/json')

    except Exception as e:
        print(f"An error occurred: {e}")
        error_payload = json.dumps({"error": f"서버 내부 오류 발생: {str(e)}"})
        return Response(error_payload, status=500, mimetype='application/json')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True, use_reloader=False)