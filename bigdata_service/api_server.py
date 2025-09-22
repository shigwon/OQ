import os
import base64
from flask import Flask, request, jsonify
from pyspark.sql import SparkSession
from find_clothes import find_one_image

# 1. Flask 앱, Spark 세션, 이미지 디렉토리 경로를 초기화합니다.
app = Flask(__name__)
spark = SparkSession.builder.appName("ClothingAPI_SparkSession").getOrCreate()
# EC2에 이미지가 저장된 실제 로컬 경로로 수정해주세요.
IMAGE_DIR = "/path/to/your/images"

# 2. API 엔드포인트를 정의합니다.
@app.route('/find-clothing', methods=['GET'])
def find_clothing_api():
    # 3. URL 파라미터로 사용자 요청을 받습니다.
    category = request.args.get('category')
    color = request.args.get('color')
    material = request.args.get('material')

    if not all([category, color, material]):
        return jsonify({"error": "Missing parameters. Required: category, color, material"}), 400

    # 4. find_one_image 함수를 호출하여 HDFS 내 이미지 '경로'를 찾습니다.
    hdfs_image_path = find_one_image(
        spark=spark,
        category_name=category,
        color=color,
        fiber_composition=material
    )

    # 5. Base64 인코딩 로직을 추가합니다.
    try:
        # HDFS 경로에서 순수 파일명(예: image_001.jpg)을 추출합니다.
        image_filename = os.path.basename(hdfs_image_path)

        # 기본 이미지나 오류 응답은 인코딩하지 않고 바로 파일명만 반환합니다.
        if image_filename in ["default_image.jpg", "invalid_category.jpg"]:
             return jsonify({
                "filename": image_filename,
                "image_base64": None,
                "message": "No specific image found."
            })

        # EC2 로컬 경로와 파일명을 조합하여 실제 파일 위치를 찾습니다.
        local_image_path = os.path.join(IMAGE_DIR, image_filename)

        # 로컬 이미지 파일을 찾아 Base64로 인코딩합니다.
        with open(local_image_path, "rb") as image_file:
            encoded_string = base64.b64encode(image_file.read()).decode('utf-8')

    except FileNotFoundError:
        return jsonify({"error": f"Image file not found on server: {image_filename}"}), 404
    except Exception as e:
        return jsonify({"error": f"An error occurred: {str(e)}"}), 500

    # 6. 인코딩된 이미지와 파일명을 JSON 형태로 최종 반환합니다.
    return jsonify({
        "filename": image_filename,
        "image_base64": encoded_string
    })

# 7. API 서버를 시작합니다.
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True, use_reloader=False)