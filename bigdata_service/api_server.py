# 1. 필요한 라이브러리들을 가져옵니다.
import os
import base64
from flask import Flask, request, jsonify
from pyspark.sql import SparkSession
from find_clothes import find_multiple_images

# 2. Flask 애플리케이션과 Spark 세션을 초기화합니다.
app = Flask(__name__)
spark = SparkSession.builder.appName("ClothingAPI_SparkSession").getOrCreate()

# 3. EC2 서버에 실제 이미지들이 저장된 기본 폴더 경로를 설정합니다.
IMAGE_DIR = "/home/ubuntu/dataset/image"

# 4. 여러 세트를 찾는 API 엔드포인트를 정의합니다.
@app.route('/find-clothing-sets', methods=['POST'])
def find_clothing_sets_api():
    # 5. 요청 본문(body)에서 JSON 데이터를 가져옵니다.
    try:
        data = request.get_json()
        # 요청 형식에 맞춰 'outfit-sets' 키를 사용합니다.
        sets_requests = data['outfit-sets']
    except Exception as e:
        return jsonify({"error": f"잘못된 요청 형식입니다: {e}"}), 400

    # 6. Spark 함수에 전달할 평탄화된 요청 리스트와, 원래 구조로 되돌릴 때 사용할 맵을 만듭니다.
    flat_requests = []
    request_map = {}
    flat_idx = 0
    for s in sets_requests:
        set_index = s.get("set-index")
        if set_index is None:
            continue

        if 'top' in s:
            flat_requests.append(s['top'])
            request_map[flat_idx] = {"set_index": set_index, "type": "top"}
            flat_idx += 1
        if 'bottom' in s:
            flat_requests.append(s['bottom'])
            request_map[flat_idx] = {"set_index": set_index, "type": "bottom"}
            flat_idx += 1

    # 7. Spark 함수를 단 한 번 호출하여 모든 결과를 가져옵니다.
    results = find_multiple_images(spark, flat_requests)

    # 8. 최종 응답을 조립하기 위한 딕셔셔너리를 준비합니다.
    response_sets_dict = {}

    # 9. Spark 결과를 순회하며 각 이미지를 인코딩하고 최종 응답 구조에 맞게 채워넣습니다.
    for row in results:
        row_dict = row.asDict()
        request_id = row_dict['request_id']

        original_info = request_map[request_id]
        original_request_data = flat_requests[request_id]

        set_index = original_info['set_index']
        item_type = original_info['type']

        if set_index not in response_sets_dict:
            response_sets_dict[set_index] = {"set-index": set_index}

        try:
            image_filename = os.path.basename(row_dict['image_path'])
            category = original_request_data['category']
            local_image_path = os.path.join(IMAGE_DIR, category, image_filename)

            with open(local_image_path, "rb") as image_file:
                encoded_string = base64.b64encode(image_file.read()).decode('utf-8')

            response_sets_dict[set_index][item_type] = {
                "filename": image_filename,
                "image_base64": encoded_string
            }
        except Exception as e:
            print(f"이미지 처리 오류 ({local_image_path}): {e}")
            response_sets_dict[set_index][item_type] = {"error": "이미지를 처리할 수 없습니다."}

    # 10. 최종 응답 리스트를 생성하면서 키 순서를 명시적으로 지정합니다.

    # 먼저 set-index를 기준으로 정렬된 중간 결과를 준비합니다.
    sorted_sets_values = sorted(response_sets_dict.values(), key=lambda x: x.get('set-index', 0))

    final_response_list = []
    for s in sorted_sets_values:
        # 새로운 딕셔너리를 원하는 순서대로 만듭니다.
        ordered_set = {
            "set-index": s.get("set-index")
        }
        # 'top' 키가 있는 경우에만 추가합니다.
        if "top" in s:
            ordered_set["top"] = s["top"]
        # 'bottom' 키가 있는 경우에만 추가합니다.
        if "bottom" in s:
            ordered_set["bottom"] = s["bottom"]

        final_response_list.append(ordered_set)

    return jsonify({"outfit-sets-results": final_response_list})


# 11. 이 파이썬 파일을 직접 실행했을 때만 Flask 서버를 구동합니다.
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True, use_reloader=False)

