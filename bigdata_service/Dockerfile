FROM openjdk:8-jdk-slim

RUN apt-get update && apt-get install -y \
    python3 python3-dev python3-pip curl wget procps \
 && apt-get clean && rm -rf /var/lib/apt/lists/*

# python 명령 통일
RUN ln -s /usr/bin/python3 /usr/bin/python
ENV PYSPARK_PYTHON=python3
ENV PYSPARK_DRIVER_PYTHON=python3

WORKDIR /app

# requirements.txt 예시: 
# Flask==3.* 
# pyspark==3.3.4
COPY requirements.txt ./
RUN pip3 install --no-cache-dir -r requirements.txt

# 앱 복사
COPY *.py ./
RUN mkdir -p /app/images

# Flask 서버 설정/포트
EXPOSE 5000
ENV FLASK_APP=api_server.py
ENV FLASK_ENV=production
ENV FLASK_RUN_HOST=0.0.0.0
ENV FLASK_RUN_PORT=5000

# 헬스체크(내부 5000)
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:5000/find-clothing?category=test&color=test&material=test || exit 1

CMD ["python", "api_server.py"]