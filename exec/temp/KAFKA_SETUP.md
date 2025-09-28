# Kafka 병렬 처리 시스템 설정 가이드

## 개요

AI 서버 요청을 Kafka를 통해 병렬 처리하도록 시스템을 개선했습니다.

### 아키텍처

```
Frontend → Backend → Kafka Producer → ai-request Topic
                                         ↓ (partitions)
                                    AI Consumer Group (병렬 처리)
                                         ↓
                                    ai-response Topic
                                         ↓
                      Backend Consumer → Frontend
```

### 주요 변경사항

1. **AI 서버**: Kafka Consumer로 전환, 다중 인스턴스 병렬 처리
2. **Backend**: Kafka Producer/Consumer 추가, Correlation ID 기반 응답 매칭
3. **메시지 큐**: Kafka를 통한 비동기 메시지 전달

## 설치 및 실행

### 1. Kafka 환경 설정

#### .env 파일에 추가 (ai/.env)
```bash
KAFKA_BOOTSTRAP_SERVERS=localhost:9092
KAFKA_REQUEST_TOPIC=ai-request
KAFKA_RESPONSE_TOPIC=ai-response
KAFKA_CONSUMER_GROUP=ai-agent-group
```

#### Backend 환경변수 (.env)
```bash
KAFKA_BOOTSTRAP_SERVERS=localhost:9092
KAFKA_REQUEST_TOPIC=ai-request
KAFKA_RESPONSE_TOPIC=ai-response
KAFKA_CONSUMER_GROUP=backend-consumer-group
```

### 2. Kafka 실행

#### Docker Compose로 Kafka 시작
```bash
docker-compose -f docker-compose.kafka.yml up -d
```

서비스:
- **Zookeeper**: 포트 2181
- **Kafka**: 포트 9092
- **Kafka UI**: http://localhost:8090 (모니터링 도구)

### 3. 의존성 설치

#### AI 서버 (Python)
```bash
cd ai
pip install -r requirements.txt
```

새로운 패키지:
- `aiokafka>=0.11.0`
- `kafka-python>=2.0.2`

#### Backend (Spring Boot)
```bash
cd backend
./gradlew build
```

새로운 의존성:
- `spring-kafka`

### 4. AI Consumer 실행 (병렬 처리)

AI 서버를 여러 인스턴스로 실행하여 병렬 처리:

```bash
# 터미널 1 - AI Consumer 1
cd ai
python kafka_consumer.py

# 터미널 2 - AI Consumer 2
cd ai
python kafka_consumer.py

# 터미널 3 - AI Consumer 3 (필요시)
cd ai
python kafka_consumer.py
```

각 Consumer는 Kafka partition에서 메시지를 독립적으로 처리합니다.

### 5. Backend 실행

```bash
cd backend
./gradlew bootRun
```

Backend는 자동으로:
- Kafka Producer로 요청 전송
- Kafka Consumer로 응답 수신
- Correlation ID로 요청-응답 매칭

## 동작 방식

### 요청 흐름

1. **Frontend → Backend**
   - 사용자가 AI 요청 전송

2. **Backend → Kafka (Producer)**
   - Correlation ID 생성 (UUID)
   - `ai-request` Topic에 메시지 publish
   - 응답 대기 Future 등록

3. **Kafka → AI Consumer (병렬)**
   - Consumer Group의 각 인스턴스가 partition에서 메시지 pull
   - 병렬로 AI 처리 수행

4. **AI Consumer → Kafka (Producer)**
   - 처리 완료 후 `ai-response` Topic에 결과 publish
   - Correlation ID 포함

5. **Kafka → Backend (Consumer)**
   - Correlation ID로 대기 중인 Future 찾기
   - 응답 전달

6. **Backend → Frontend**
   - 최종 응답 반환

### Correlation ID 매칭

```java
// Backend에서 요청 전송
String correlationId = kafkaAiProducer.sendAiRequest(requestBody);
CompletableFuture<Map<String, Object>> future =
    kafkaAiConsumer.registerPendingResponse(correlationId);

// 응답 수신
Map<String, Object> response = future.get(60000, TimeUnit.MILLISECONDS);
```

## 병렬 처리 확장

### Partition 수 증가

더 많은 병렬 처리를 위해 partition 수 증가:

```bash
# Kafka 컨테이너 접속
docker exec -it kafka bash

# Topic partition 수정 (예: 6개)
kafka-topics --bootstrap-server localhost:9092 --alter --topic ai-request --partitions 6
```

그 후 AI Consumer를 6개까지 실행하면 각각 1개 partition 담당

### Consumer 수 증가

```bash
# AI Consumer를 원하는 만큼 실행
python kafka_consumer.py  # 터미널 1
python kafka_consumer.py  # 터미널 2
python kafka_consumer.py  # 터미널 3
...
```

최대 Consumer 수 = Partition 수

## 모니터링

### Kafka UI

브라우저에서 http://localhost:8090 접속:
- Topic 메시지 확인
- Consumer lag 모니터링
- Partition 분배 상태 확인

### 로그 확인

#### AI Consumer
```bash
# 각 Consumer의 처리 로그
INFO - Processing request - CorrelationId: xxx, User: xxx
INFO - Response sent - CorrelationId: xxx
```

#### Backend
```bash
# Kafka 전송/수신 로그
INFO - Sending AI request to Kafka - CorrelationId: xxx
INFO - Received AI response from Kafka - CorrelationId: xxx
```

## 주요 파일

### AI 서버
- `ai/kafka_consumer.py`: Kafka Consumer 구현 (병렬 처리)
- `ai/requirements.txt`: Kafka 라이브러리 추가

### Backend
- `backend/src/main/java/com/ssafy/oq/ai/kafka/KafkaAiProducer.java`: 요청 전송
- `backend/src/main/java/com/ssafy/oq/ai/kafka/KafkaAiConsumer.java`: 응답 수신
- `backend/src/main/java/com/ssafy/oq/ai/kafka/KafkaConfig.java`: Kafka 설정
- `backend/src/main/java/com/ssafy/oq/ai/service/KafkaAiService.java`: Kafka 통합 서비스
- `backend/build.gradle`: spring-kafka 의존성

### 설정
- `docker-compose.kafka.yml`: Kafka 환경
- `backend/src/main/resources/application.properties`: Kafka 설정

## 문제 해결

### 1. Kafka 연결 실패
```bash
# Kafka 상태 확인
docker ps | grep kafka

# 로그 확인
docker logs kafka
docker logs zookeeper
```

### 2. 응답 타임아웃
- `application.properties`에서 `kafka.ai.response.timeout` 증가
- AI Consumer 수 증가로 처리 속도 향상

### 3. Consumer가 메시지를 받지 못함
```bash
# Topic 확인
docker exec -it kafka bash
kafka-topics --bootstrap-server localhost:9092 --list
kafka-topics --bootstrap-server localhost:9092 --describe --topic ai-request
```

## 기존 HTTP 방식과 비교

### 기존 (HTTP)
- 순차 처리: 한 번에 1개 요청만 처리
- 동기 방식: Backend가 응답 대기 중 블로킹
- 확장 어려움: AI 서버 인스턴스 추가해도 부하분산 안됨

### 개선 (Kafka)
- 병렬 처리: 여러 요청 동시 처리
- 비동기 방식: Backend는 다른 작업 가능
- 쉬운 확장: Consumer 추가만으로 처리량 증가
- 내결함성: Consumer 장애 시 다른 Consumer가 처리