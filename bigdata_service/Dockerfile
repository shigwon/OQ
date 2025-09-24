# 1. 베이스 이미지 선택
FROM openjdk:8-jdk-slim

# 2. 시스템 패키지 및 Python 설치
RUN apt-get update && apt-get install -y \
    python3 python3-pip curl wget procps \
 && apt-get clean && rm -rf /var/lib/apt/lists/*

RUN ln -s /usr/bin/python3 /usr/bin/python
ENV PYSPARK_PYTHON=python3
ENV PYSPARK_DRIVER_PYTHON=python3

# 3. 작업 디렉토리 설정
WORKDIR /app

# 4. Python 라이브러리 설치 (Gunicorn 추가)
# requirements.txt 파일에 'gunicorn' 라인을 추가해주세요.
COPY requirements.txt ./
RUN pip3 install --no-cache-dir -r requirements.txt

# 5. EC2 호스트의 Hadoop 설정 파일을 컨테이너 안으로 복사
# Docker 빌드 시, 호스트의 실제 경로에 있는 설정 파일들을 가져와 컨테이너에 심어줍니다.
COPY /home/ubuntu/hadoop-3.3.6/etc/hadoop/core-site.xml /etc/hadoop/conf/
COPY /home/ubuntu/hadoop-3.3.6/etc/hadoop/hdfs-site.xml /etc/hadoop/conf/

# 6. 애플리케이션 코드 복사
COPY *.py ./

# 7. 포트 노출
EXPOSE 5000

# 8. Gunicorn 프로덕션 서버로 앱 실행
CMD ["gunicorn", "--workers", "3", "--bind", "0.0.0.0:5000", "--timeout", "120", "api_server:app"]