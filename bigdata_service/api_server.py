# 1. 필요한 라이브러리들을 가져옵니다.
import os  # 파일 경로를 다루기 위해 사용합니다.
import base64  # 이미지를 Base64로 인코딩하기 위해 사용합니다.
from flask import Flask, request, jsonify  # Flask 웹 서버 기능을 사용합니다.
from pyspark.sql import SparkSession  # Spark 세션을 사용하기 위해 필요합니다.
from find_clothes import find_one_image  # 우리가 만든 Spark 검색 함수를 가져옵니다.

# 2. Flask 애플리케이션과 Spark 세션을 초기화합니다.
app = Flask(__name__)
spark = SparkSession.builder.appName("ClothingAPI_SparkSession").getOrCreate()

# 3. EC2 서버에 실제 이미지들이 저장된 기본 폴더 경로를 설정합니다.
IMAGE_DIR = "/home/ubuntu/dataset/image"

# 4. '/find-clothing' 라는 URL 경로에 대한 API 엔드포인트를 정의합니다.
@app.route('/find-clothing', methods=['GET'])
def find_clothing_api():
    # 5. URL의 쿼리 파라미터(예: ?category=t-shirt)로부터 요청 값을 받습니다.
    category_req = request.args.get('category')
    color_req = request.args.get('color')
    material_req = request.args.get('material')

    # 필수 파라미터가 하나라도 누락된 경우, 400 에러를 반환합니다.
    if not all([category_req, color_req, material_req]):
        return jsonify({"error": "필수 파라미터가 누락되었습니다. (category, color, material)"}), 400

    # 6. find_clothes.py의 함수를 호출하여 HDFS에서 이미지 정보를 검색합니다.
    # 이 함수는 이제 경로와 카테고리가 담긴 딕셔너리를 반환합니다.
    result_dict = find_one_image(
        spark=spark,
        category_name=category_req,
        color=color_req,
        fiber_composition=material_req
    )

    # 7. Spark 검색 결과에 'error' 키가 포함되어 있는지 확인합니다.
    if "error" in result_dict:
        # 에러가 있다면, 해당 에러 메시지를 담아 404 상태 코드로 반환합니다.
        return jsonify(result_dict), 404

    # 8. 성공적인 결과를 처리하여 이미지를 인코딩합니다.
    try:
        # 검색 결과 딕셔너리에서 HDFS 경로와 카테고리 이름을 추출합니다.
        hdfs_image_path = result_dict.get("path")
        category_found = result_dict.get("category")

        # 전체 HDFS 경로에서 순수한 파일 이름(예: 'image_001.jpg')을 추출합니다.
        image_filename = os.path.basename(hdfs_image_path)

        # 기본 경로, 카테고리 폴더명, 파일명을 조합하여 EC2 로컬의 최종 이미지 경로를 완성합니다.
        # 예: /home/ubuntu/dataset/image/t-shirt/image_001.jpg
        local_image_path = os.path.join(IMAGE_DIR, category_found, image_filename)

        # 완성된 경로의 이미지 파일을 바이너리 읽기 모드('rb')로 엽니다.
        with open(local_image_path, "rb") as image_file:
            # 파일을 읽고 Base64로 인코딩한 후, 웹에서 사용 가능한 utf-8 문자열로 변환합니다.
            encoded_string = base64.b64encode(image_file.read()).decode('utf-8')

    except FileNotFoundError:
        # 만약 EC2 로컬 경로에 해당 파일이 없을 경우, 404 에러를 반환합니다.
        return jsonify({"error": f"서버에서 이미지 파일을 찾을 수 없습니다: {local_image_path}"}), 404
    except Exception as e:
        # 그 외 다른 예외가 발생했을 경우, 500 서버 에러를 반환합니다.
        return jsonify({"error": f"이미지 처리 중 오류 발생: {str(e)}"}), 500

    # 9. 모든 과정이 성공하면, 파일명과 Base64로 인코딩된 이미지 문자열을 JSON 형태로 반환합니다.
    return jsonify({
        "filename": image_filename,
        "image_base64": encoded_string
    })

# 10. 이 파이썬 파일을 직접 실행했을 때만 Flask 서버를 구동합니다.
if __name__ == '__main__':
    # host='0.0.0.0'는 EC2 외부에서도 접속 가능하게 합니다.
    # use_reloader=False는 Spark 세션과의 충돌을 방지하는 중요한 설정입니다.
    app.run(host='0.0.0.0', port=5000, debug=True, use_reloader=False)

