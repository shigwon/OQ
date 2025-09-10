-- 옷 추천 시스템 데이터베이스 스키마

-- 데이터베이스 생성
CREATE DATABASE IF NOT EXISTS clothing_recommendation 
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE clothing_recommendation;

-- 사용자 테이블
CREATE TABLE IF NOT EXISTS users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE,
    name VARCHAR(100) NOT NULL,
    gender ENUM('male', 'female', 'other') DEFAULT 'other',
    age INT,
    address VARCHAR(255) NOT NULL,  -- 날씨 API용 주소
    city VARCHAR(100),              -- 도시명 (OpenWeather API용)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 사용자 선호도 테이블
CREATE TABLE IF NOT EXISTS user_preferences (
    preference_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    style_preference VARCHAR(50), -- 미니멀, 클래식, 트렌디, 캐주얼, 포멀, 댄디 등
    budget_range ENUM('low', 'medium', 'high') DEFAULT 'medium',
    preferred_colors JSON,        -- ["블랙", "화이트", "네이비"] 형태
    body_type VARCHAR(50),
    preferred_brands JSON,        -- ["유니클로", "자라", "COS"] 형태
    avoid_items JSON,            -- 싫어하는 아이템들
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 추천 히스토리 테이블
CREATE TABLE IF NOT EXISTS recommendation_history (
    history_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    occasion VARCHAR(100),        -- 데이트, 회사, 파티 등
    season VARCHAR(20),
    weather_conditions JSON,      -- 날씨 정보 저장
    recommendations JSON,         -- 추천된 옷들 정보
    user_feedback ENUM('like', 'dislike', 'neutral') DEFAULT 'neutral',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 대화 히스토리 테이블  
CREATE TABLE IF NOT EXISTS conversation_history (
    conversation_id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    user_input TEXT NOT NULL,
    ai_response TEXT,
    session_id VARCHAR(100),      -- 대화 세션 구분용
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- 날씨 캐시 테이블 (API 호출 최적화)
CREATE TABLE IF NOT EXISTS weather_cache (
    cache_id INT PRIMARY KEY AUTO_INCREMENT,
    city VARCHAR(100) NOT NULL,
    weather_data JSON NOT NULL,   -- OpenWeather API 응답 저장
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_city_expires (city, expires_at)
);

-- 샘플 데이터 삽입
INSERT INTO users (username, name, gender, age, address, city) VALUES 
('john_doe', '김철수', 'male', 28, '서울특별시 강남구 역삼동', 'Seoul'),
('jane_smith', '이영희', 'female', 25, '부산광역시 해운대구 우동', 'Busan'),
('user_test', '박민수', 'male', 32, '대구광역시 중구 동성로', 'Daegu');

INSERT INTO user_preferences (user_id, style_preference, budget_range, preferred_colors, body_type) VALUES 
(1, 'minimal', 'medium', '["블랙", "화이트", "그레이"]', 'slim'),
(2, 'trendy', 'high', '["핑크", "베이지", "화이트"]', 'standard'),
(3, 'classic', 'medium', '["네이비", "브라운", "화이트"]', 'large');

-- 인덱스 생성 (성능 최적화)
CREATE INDEX idx_users_city ON users(city);
CREATE INDEX idx_conversation_user_session ON conversation_history(user_id, session_id);
CREATE INDEX idx_recommendation_user_date ON recommendation_history(user_id, created_at);