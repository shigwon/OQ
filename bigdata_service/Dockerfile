# Java 8과 Python이 모두 필요한 PySpark 환경을 위한 베이스 이미지
FROM openjdk:8-jdk-slim

# Python 3.10 및 필수 패키지 설치 (EC2와 동일한 버전)
RUN apt-get update && apt-get install -y \
    python3.10 \
    python3.10-dev \
    python3-pip \
    curl \
    wget \
    procps \
    ssh \
    openssh-client \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Python 심볼릭 링크 생성
RUN ln -s /usr/bin/python3.10 /usr/bin/python

# 작업 디렉토리 설정
WORKDIR /app

# EC2 서버와 동일한 환경 변수 설정
ENV JAVA_HOME=/usr/lib/jvm/java-8-openjdk-amd64
ENV PDSH_RCMD_TYPE=ssh

# Spark 환경 변수 (EC2와 동일)
ENV SPARK_HOME=/opt/spark-3.3.4-bin-hadoop3
ENV PATH=$PATH:$SPARK_HOME/bin:$SPARK_HOME/sbin

# Hadoop 환경 변수 (EC2와 동일)
ENV HADOOP_HOME=/opt/hadoop-3.3.6
ENV PATH=$PATH:$HADOOP_HOME/bin:$HADOOP_HOME/sbin
ENV HADOOP_CONF_DIR=$HADOOP_HOME/etc/hadoop
ENV YARN_CONF_DIR=$HADOOP_HOME/etc/hadoop

# PySpark 환경 변수 (EC2와 동일한 Python 3.10)
ENV PYSPARK_PYTHON=python3.10
ENV PYSPARK_DRIVER_PYTHON=python3.10

# Python 요구사항 설치
COPY requirements.txt ./
RUN pip3 install --no-cache-dir -r requirements.txt

# 애플리케이션 파일 복사
COPY *.py ./

# 이미지 저장 디렉토리 생성 (필요시)
RUN mkdir -p /app/images

# Flask 서버 포트 노출
EXPOSE 5000

# 환경 변수 설정
ENV FLASK_APP=api_server.py
ENV FLASK_ENV=production
ENV FLASK_RUN_HOST=0.0.0.0
ENV FLASK_RUN_PORT=5000

# 헬스체크 추가
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:5000/find-clothing?category=test&color=test&material=test || exit 1

# Flask 서버 실행
CMD ["python", "api_server.py"]