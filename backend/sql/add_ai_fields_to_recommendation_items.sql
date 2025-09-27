-- AI 추천 정보를 저장하기 위한 컬럼 추가
-- recommendation_items 테이블에 categoryName, color, material 컬럼 추가

ALTER TABLE recommendation_items
ADD COLUMN category_name VARCHAR(50) COMMENT '옷 카테고리 (coat, jacket, t-shirt, bottom 등)',
ADD COLUMN color VARCHAR(20) COMMENT '색상 (Black, White, Gray, Red 등)',
ADD COLUMN material VARCHAR(50) COMMENT '재질 (Cotton, Wool, Polyester 등)';

-- 인덱스 추가 (검색 성능 향상)
CREATE INDEX idx_recommendation_items_category ON recommendation_items(category_name);
CREATE INDEX idx_recommendation_items_color ON recommendation_items(color);
CREATE INDEX idx_recommendation_items_material ON recommendation_items(material);