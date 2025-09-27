# 1. 필요한 라이브러리들을 가져옵니다.
import os
import findspark
import json
from datetime import timedelta
from urllib.parse import urlparse

# .env 파일 로드를 위해 dotenv 라이브러리 추가
from dotenv import load_dotenv
from minio import Minio
from flask import Flask, request, Response
from find_clothes import find_outfit_set

# .env 파일에 정의된 환경 변수를 로드
load_dotenv()

# 2. Spark를 사용하기 전에 초기화합니다.
findspark.init()

# 3. Flask 애플리케이션을 초기화합니다.
app = Flask(__name__)

# --- MinIO 클라이언트 설정 (기존과 동일) ---
MINIO_ENDPOINT = os.getenv("MINIO_ENDPOINT")
MINIO_ACCESS_KEY = os.getenv("MINIO_ACCESS_KEY")
MINIO_SECRET_KEY = os.getenv("MINIO_SECRET_KEY")
BUCKET_NAME = os.getenv("MINIO_BUCKET_NAME")
PUBLIC_DOMAIN = os.getenv("PUBLIC_DOMAIN")

minio_client = None
try:
    if not all([MINIO_ENDPOINT, MINIO_ACCESS_KEY, MINIO_SECRET_KEY, BUCKET_NAME, PUBLIC_DOMAIN]):
        raise ValueError("MinIO 접속에 필요한 환경 변수가 .env 파일에 올바르게 설정되지 않았습니다.")

    minio_client = Minio(
        MINIO_ENDPOINT,
        access_key=MINIO_ACCESS_KEY,
        secret_key=MINIO_SECRET_KEY,
        secure=False
    )
    print("MinIO client successfully initialized.")

except Exception as e:
    print(f"CRITICAL: Error initializing MinIO client: {e}")

def generate_presigned_url(hdfs_path):
    """MinIO Pre-signed URL을 생성하고 외부 접속용으로 변환합니다."""
    if not hdfs_path or not minio_client:
        return {}

    try:
        parsed_path = urlparse(hdfs_path).path
        base_hdfs_path = '/user/ubuntu/dataset/image/'
        if base_hdfs_path in parsed_path:
            object_name = parsed_path.split(base_hdfs_path, 1)[-1]
        else:
            print(f"WARNING: Unexpected HDFS path format from: {hdfs_path}")
            return {"error": "Invalid HDFS path format."}

        presigned_url = minio_client.presigned_get_object(
            BUCKET_NAME,
            object_name,
            expires=timedelta(minutes=10),
        )

        internal_host = urlparse(presigned_url).netloc
        source_url_base = f"http://{internal_host}/{BUCKET_NAME}"
        target_url_base = f"{PUBLIC_DOMAIN}/images"
        public_url = presigned_url.replace(source_url_base, target_url_base)

        return {"image_url": public_url}

    except Exception as e:
        print(f"URL 생성 오류! (Attempted Object: '{object_name if 'object_name' in locals() else 'unknown'}'): {e}")
        return {"error": "이미지 URL을 생성할 수 없습니다."}


@app.route('/find-outfits', methods=['POST'])
def find_outfits_api():
    """JSON 요청을 받아 여러 옷 세트에 대한 Pre-signed URL을 반환합니다."""
    if not minio_client:
        return Response(json.dumps({"error": "MinIO 서비스가 초기화되지 않았습니다."}), status=503, mimetype='application/json')

    try:
        request_data = request.get_json()
        if not request_data or 'outfit-sets' not in request_data:
            return Response(json.dumps({"error": "요청 본문에 'outfit-sets' 키가 포함된 JSON이 필요합니다."}), status=400, mimetype='application/json')
    except Exception as e:
        return Response(json.dumps({"error": f"JSON 파싱 실패: {str(e)}"}), status=400, mimetype='application/json')

    results = []
    outfit_sets_requests = request_data['outfit-sets']

    try:
        for outfit_set in outfit_sets_requests:
            set_index = outfit_set.get('set-index')
            top_criteria = outfit_set.get('top')
            bottom_criteria = outfit_set.get('bottom')

            if not all([set_index, top_criteria, bottom_criteria]):
                continue

            # find_outfit_set 호출 시 더 이상 'spark' 인자를 전달하지 않습니다.
            found_paths = find_outfit_set(
                top_criteria=top_criteria,
                bottom_criteria=bottom_criteria
            )

            # URL 생성 로직은 동일
            top_path = found_paths.get("top_image_path")
            top_data = generate_presigned_url(top_path)
            if not top_data.get("image_url"):
                top_data = {"error": "조건에 맞는 상의를 찾을 수 없습니다."}

            bottom_path = found_paths.get("bottom_image_path")
            bottom_data = generate_presigned_url(bottom_path)
            if not bottom_data.get("image_url"):
                bottom_data = {"error": "조건에 맞는 하의를 찾을 수 없습니다."}

            results.append({
                "set-index": set_index,
                "top": top_data,
                "bottom": bottom_data
            })

        final_payload = {"outfit-sets-results": results}
        return Response(json.dumps(final_payload, ensure_ascii=False, indent=2), mimetype='application/json')

    except Exception as e:
        print(f"ERROR in find_outfits_api: {e}")
        return Response(json.dumps({"error": f"서버 내부 오류 발생: {str(e)}"}), status=500, mimetype='application/json')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000)