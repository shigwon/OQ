# 1. 베이스 이미지 선택
FROM openjdk:8-jdk-slim

# 2. 시스템 패키지 및 Python 설치
RUN apt-get update && apt-get install -y \
    python3 python3-pip \
    procps \
 && apt-get clean && rm -rf /var/lib/apt/lists/*

RUN ln -s /usr/bin/python3 /usr/bin/python

# 3. Spark/Hadoop 환경 변수 설정
# 컨테이너 실행 시 EC2 호스트의 폴더가 마운트될 것이므로,
# 그 경로를 기준으로 환경 변수를 미리 설정해줍니다.
ENV SPARK_HOME=/opt/spark-3.3.4-bin-hadoop3
ENV HADOOP_HOME=/opt/hadoop-3.3.6
ENV HADOOP_CONF_DIR=$HADOOP_HOME/etc/hadoop
ENV PYTHONPATH=$SPARK_HOME/python:$SPARK_HOME/python/lib/py4j-0.10.9.5-src.zip
ENV PATH=$PATH:$SPARK_HOME/bin:$HADOOP_HOME/bin

# 4. 작업 디렉토리 설정
WORKDIR /app

# 5. Python 라이브러리 설치 (Gunicorn 추가)
COPY requirements.txt ./
RUN pip3 install --no-cache-dir -r requirements.txt

# 6. 애플리케이션 코드 복사
COPY api_server.py find_clothes.py ./

# 7. 포트 노출
EXPOSE 5000

# 8. Gunicorn 프로덕션 서버로 앱 실행
CMD ["gunicorn", "--workers", "3", "--bind", "0.0.0.0:5000", "--timeout", "120", "api_server:app"]