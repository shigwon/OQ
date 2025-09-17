# 🚀 하둡 빅데이터 시스템 배포 가이드

## 📋 시스템 아키텍처

```
┌─────────────────────────────────────────────────────────────────┐
│                     빅데이터 의류 추천 시스템                    │
├─────────────────────┬─────────────────────┬─────────────────────┤
│    현재 서비스      │     하둡 클러스터   │      데이터 흐름     │
│    (기존 EC2)       │     (새 EC2)        │                     │
├─────────────────────┼─────────────────────┼─────────────────────┤
│ • React Frontend    │ • Hadoop 3.3.4     │ • 의류 이미지       │
│ • Spring Backend    │ • Spark 3.4.1      │ • JSON 메타데이터   │
│ • AI Agent (GPT)    │ • HDFS Storage      │ • 실시간 검색 API   │
│ • API Gateway       │ • Data Processing   │ • 배치 처리 작업   │
└─────────────────────┴─────────────────────┴─────────────────────┘
```

## 🛠️ 1단계: 하둡 EC2 인스턴스 생성

### EC2 인스턴스 사양 권장사항

```yaml
인스턴스 타입: t3.xlarge (최소 t3.large)
CPU: 4 vCPU 이상
메모리: 16GB 이상
스토리지:
  - 루트 볼륨: 30GB (gp3)
  - 데이터 볼륨: 100GB+ (gp3) - 의류 이미지 저장용
OS: Ubuntu 20.04 LTS
```

### 보안 그룹 설정

```bash
# 인바운드 규칙
포트 22    (SSH)           - 관리용
포트 9000  (HDFS)          - 하둡 파일시스템
포트 9870  (NameNode UI)   - HDFS 웹 인터페이스
포트 8088  (YARN)          - 리소스 매니저
포트 7077  (Spark Master)  - 스파크 마스터
포트 8080  (Spark UI)      - 스파크 웹 인터페이스
포트 4040  (Spark Jobs)    - 스파크 작업 모니터링
포트 8000  (Custom API)    - 데이터 API 서비스
```

## 🔧 2단계: 하둡 클러스터 설치

### 자동 설치 스크립트 실행

```bash
# 1. EC2에 접속
ssh -i your-key.pem ubuntu@your-hadoop-ec2-ip

# 2. 설치 스크립트 다운로드
wget https://raw.githubusercontent.com/your-repo/bigdata_service/hadoop_setup.sh

# 3. 실행 권한 부여
chmod +x hadoop_setup.sh

# 4. 설치 실행 (약 10-15분 소요)
sudo ./hadoop_setup.sh
```

### 수동 설치 후 확인

```bash
# hadoop 사용자로 전환
sudo su - hadoop

# 서비스 시작
./start-hadoop.sh

# 서비스 상태 확인
jps
# 결과 예시:
# 12345 NameNode
# 12456 DataNode
# 12567 ResourceManager
# 12678 NodeManager
# 12789 Master
# 12890 Worker
```

## 📊 3단계: 의류 데이터 업로드

### 로컬에서 데이터 전송

```bash
# 1. 현재 프로젝트에서 데이터 압축
cd /path/to/S13P21C202
tar -czf clothing_data.tar.gz data/

# 2. 하둡 EC2로 전송
scp -i your-key.pem clothing_data.tar.gz ubuntu@hadoop-ec2-ip:/home/ubuntu/

# 3. 하둡 EC2에서 압축 해제
ssh -i your-key.pem ubuntu@hadoop-ec2-ip
tar -xzf clothing_data.tar.gz
```

### HDFS에 데이터 업로드

```bash
# hadoop 사용자로 전환
sudo su - hadoop

# 업로드 스크립트 실행
python3 /path/to/data_upload_script.py /home/ubuntu/data

# 업로드 진행 상황 모니터링
# 📊 이미지: 총 XXX개 파일 발견
# 📊 메타데이터: 총 XXX개 파일 발견
# 📈 진행률: 100.0% (XXX/XXX)
# ✅ 업로드 완료!
```

### 업로드 결과 확인

```bash
# HDFS 파일 확인
hdfs dfs -ls /clothing_data
hdfs dfs -count /clothing_data/images
hdfs dfs -count /clothing_data/metadata

# 웹 UI에서 확인
# http://your-hadoop-ec2-ip:9870/explorer.html#/clothing_data
```

## 🌐 4단계: 데이터 API 서비스 배포

### FastAPI 서버 설정

```bash
# 필요한 패키지 설치
pip3 install fastapi uvicorn pandas numpy aiohttp

# API 서버 파일 생성
cat > /home/hadoop/clothing_api.py << 'EOF'
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import sys
import os
sys.path.append('/path/to/bigdata_service')

from hadoop_connector import HadoopClothingConnector, ClothingDataAPI

app = FastAPI(title="Clothing BigData API")

# 하둡 커넥터 초기화
hadoop_connector = HadoopClothingConnector("localhost")
clothing_api = ClothingDataAPI(hadoop_connector)

class RecommendationRequest(BaseModel):
    tpo_info: dict
    user_preferences: dict

@app.post("/api/v1/clothing/recommendations")
async def get_recommendations(request: RecommendationRequest):
    try:
        result = clothing_api.get_clothing_recommendations(request.dict())
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "clothing-bigdata-api"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
EOF

# API 서버 시작
nohup python3 /home/hadoop/clothing_api.py > api.log 2>&1 &
```

### API 서버 테스트

```bash
# 헬스 체크
curl http://localhost:8000/health

# 추천 테스트
curl -X POST http://localhost:8000/api/v1/clothing/recommendations \
  -H "Content-Type: application/json" \
  -d '{
    "tpo_info": {
      "time": "저녁",
      "place": "레스토랑",
      "occasion": "데이트"
    },
    "user_preferences": {
      "colors": ["black", "white"],
      "gender": "여성"
    }
  }'
```

## 🔗 5단계: 기존 서비스와 연동

### 기존 EC2에서 빅데이터 연동 설정

```python
# ai/clothing_recommendation_agent.py 수정
from bigdata_clothing_agent import BigDataClothingRecommendationAgent

# 환경 변수 설정
HADOOP_API_URL = "http://your-hadoop-ec2-ip:8000"

# AI 에이전트 초기화 시 하둡 URL 전달
agent = BigDataClothingRecommendationAgent(
    gms_api_key=gms_api_key,
    user_name=user_name,
    hadoop_api_url=HADOOP_API_URL
)
```

### 백엔드 API 수정

```java
// application.yml에 하둡 설정 추가
bigdata:
  hadoop:
    api-url: http://your-hadoop-ec2-ip:8000
    enabled: true
    timeout: 30s
```

## 📈 6단계: 성능 최적화

### Spark 작업 최적화

```bash
# Spark 설정 튜닝
cat > /opt/spark/conf/spark-defaults.conf << 'EOF'
spark.sql.adaptive.enabled=true
spark.sql.adaptive.coalescePartitions.enabled=true
spark.serializer=org.apache.spark.serializer.KryoSerializer
spark.sql.cache.columnVector.enabled=true
spark.executor.memory=2g
spark.driver.memory=2g
spark.executor.cores=2
EOF
```

### HDFS 최적화

```bash
# HDFS 블록 크기 최적화 (이미지 파일용)
hdfs dfsadmin -setDefaultBlockSize 67108864  # 64MB
```

## 🔍 7단계: 모니터링 및 로그

### 웹 UI 접속 정보

```
🌐 모니터링 대시보드:
├── HDFS 상태: http://hadoop-ec2-ip:9870
├── YARN 리소스: http://hadoop-ec2-ip:8088
├── Spark 작업: http://hadoop-ec2-ip:8080
└── API 문서: http://hadoop-ec2-ip:8000/docs
```

### 로그 확인

```bash
# 하둡 로그
tail -f /opt/hadoop/logs/hadoop-hadoop-namenode-*.log

# 스파크 로그
tail -f /opt/spark/logs/spark-hadoop-master-*.out

# API 서버 로그
tail -f /home/hadoop/api.log
```

## 🚨 8단계: 트러블슈팅

### 일반적인 문제 해결

#### 1. 하둡 서비스 시작 실패
```bash
# 네임노드 포맷 재실행
hdfs namenode -format -force

# 임시 파일 정리
rm -rf /opt/hadoop/tmp/*
rm -rf /opt/hadoop/data/*
```

#### 2. HDFS 용량 부족
```bash
# 디스크 사용량 확인
hdfs dfs -df -h /

# 불필요한 파일 정리
hdfs dfs -rm -r /tmp/*
```

#### 3. Spark 작업 실패
```bash
# Spark 히스토리 서버 시작
$SPARK_HOME/sbin/start-history-server.sh

# 작업 로그 확인
http://hadoop-ec2-ip:18080
```

### 성능 모니터링

```bash
# 시스템 리소스 모니터링
htop
iostat -x 1
df -h

# 하둡 클러스터 상태
hdfs dfsadmin -report
yarn node -list
```

## 📋 체크리스트

배포 완료 후 다음 사항들을 확인하세요:

- [ ] 하둡 서비스 정상 실행 (jps 명령으로 확인)
- [ ] HDFS에 의류 데이터 업로드 완료
- [ ] Spark 최적화 데이터 생성 완료
- [ ] API 서버 정상 동작 (curl 테스트)
- [ ] 기존 서비스와 연동 테스트
- [ ] 웹 UI 접속 가능
- [ ] 로그 수집 및 모니터링 설정

## 🔧 유지보수

### 정기 백업

```bash
# 주간 HDFS 백업 스크립트
#!/bin/bash
BACKUP_DATE=$(date +%Y%m%d)
hdfs dfs -cp /clothing_data /backup/clothing_data_$BACKUP_DATE
```

### 성능 최적화 작업

```bash
# 월간 HDFS 최적화
hdfs balancer -threshold 10

# 로그 로테이션
find /opt/hadoop/logs -name "*.log" -mtime +7 -delete
```

이제 완전한 빅데이터 시스템이 구축되었습니다! 🎉