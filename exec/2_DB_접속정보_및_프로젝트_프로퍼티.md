# DB 접속 정보 등 프로젝트(ERD)에 활용되는 주요 계정 및 프로퍼티

## 1. DB 접속 정보

### 1.1 MySQL 데이터베이스
메인 데이터베이스 접속 정보 및 설정 파일입니다.

#### 설정 파일 위치
| 파일 경로 | 라인 | 설명 |
|-----------|------|------|
| `backend/src/main/resources/application.properties` | 4-7 | Spring Boot DB 연결 설정 |
| `infra/.env.template` | 13-16 | DB 환경변수 템플릿 |
| `infra/docker-compose.db.yml` | 6-10 | MySQL Docker 컨테이너 설정 |

#### 접속 정보
```yaml
Database Name: oq_db
Port: 3307 (Host) → 3306 (Container)
Driver: com.mysql.cj.jdbc.Driver
Character Set: UTF-8
```

### 1.2 JPA/Hibernate
데이터베이스 ORM 매핑을 위한 설정입니다.

#### 설정 파일 위치
| 파일 경로 | 설명 |
|-----------|------|
| `backend/src/main/resources/application.properties` | JPA 설정 (11-17행) |
| `backend/src/main/resources/data.sql` | 초기 데이터 스크립트 |

---

## 2. 인증 및 보안

### 2.1 JWT 인증
사용자 인증을 위한 JWT 토큰 설정입니다.

#### 설정 파일 위치
| 파일 경로 | 라인 | 설명 |
|-----------|------|------|
| `backend/src/main/resources/application.properties` | 24-26 | JWT 토큰 설정 |
| `infra/.env.template` | 33 | JWT_SECRET 환경변수 |

---

## 3. 메시지 큐 시스템

### 3.1 Apache Kafka
비동기 메시지 처리를 위한 메시지 큐 시스템입니다.

#### 설정 파일 위치
| 파일 경로 | 라인 | 설명 |
|-----------|------|------|
| `backend/src/main/resources/application.properties` | 63-71 | Kafka 연결 설정 |
| `infra/docker-compose.kafka.yml` | 전체 | Kafka 클러스터 구성 |

#### 토픽 구성
```yaml
Request Topic: ai-request
Response Topic: ai-response
Consumer Group: ai-agent-group
Bootstrap Servers: localhost:9092
```

---

## 4. 환경변수 설정 가이드

### 4.1 개발 환경 설정

#### 환경변수 파일 생성
```bash
cd infra/
cp .env.template .env
```

#### 필수 값 입력
```bash
nano .env
# 각 서비스 API 키 입력
```

#### Docker Compose 실행
```bash
docker-compose up -d
```

### 4.2 프로덕션 환경 설정

#### EC2 서버 접속
```bash
ssh -i key.pem ubuntu@ec2-instance
```

#### 환경변수 파일 생성
```bash
cd /home/ubuntu/S13P21C202/infra
cp .env.template .env.prod
nano .env.prod  # 실제 값 입력
```

#### Docker Compose 실행
```bash
docker-compose --env-file .env.prod up -d
```