# 1. 베이스 이미지 선택 (기존과 동일)
FROM openjdk:8-jdk-slim

# 2. 필수 시스템 패키지 및 Python 설치 (기존과 동일)
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    procps \
 && apt-get clean && rm -rf /var/lib/apt/lists/*

# python3 -> python 심볼릭 링크 (기존과 동일)
RUN ln -s /usr/bin/python3 /usr/bin/python

# 3. 💡 Java 경로 불일치 문제 해결
#    Spark가 기대하는 경로(/usr/lib/jvm/...)를 생성하고,
#    slim 이미지에 실제 설치된 Java 실행 파일로 바로가기(심볼릭 링크)를 만듭니다.
RUN mkdir -p /usr/lib/jvm/java-8-openjdk-amd64/bin && \
    ln -s $(readlink -f $(which java)) /usr/lib/jvm/java-8-openjdk-amd64/bin/java

# 4. 작업 디렉토리 설정 (기존과 동일)
WORKDIR /app

# 5. Python 라이브러리 설치 (기존과 동일)
COPY requirements.txt ./
RUN pip3 install --no-cache-dir -r requirements.txt

# 6. 애플리케이션 코드 복사 (기존과 동일)
COPY api_server.py find_clothes.py ./

# 7. 포트 노출 (기존과 동일)
EXPOSE 5000

# 8. Gunicorn 프로덕션 서버로 앱 실행 (기존과 동일)
CMD ["gunicorn", "--workers", "3", "--bind", "0.0.0.0:5000", "--timeout", "300", "api_server:app"]

