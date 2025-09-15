-- 기본 스타일 카테고리 및 이미지 데이터 초기화 스크립트

-- 스타일 카테고리 추가
INSERT INTO style_categories (category_name, display_name, description, display_order, is_active, created_at, updated_at) VALUES
('casual', '캐주얼', '편안하고 일상적인 스타일', 1, true, NOW(), NOW()),
('formal', '포멀', '격식있고 정장 스타일', 2, true, NOW(), NOW()),
('trendy', '트렌디', '최신 유행을 반영한 스타일', 3, true, NOW(), NOW()),
('minimal', '미니멀', '심플하고 깔끔한 스타일', 4, true, NOW(), NOW()),
('vintage', '빈티지', '복고풍 스타일', 5, true, NOW(), NOW()),
('street', '스트릿', '거리 패션 스타일', 6, true, NOW(), NOW())
ON DUPLICATE KEY UPDATE
display_name = VALUES(display_name),
description = VALUES(description),
updated_at = NOW();

-- 기본 스타일 이미지 추가 (S3에 업로드된 기본 이미지들 사용)
-- 실제 S3 URL로 교체해야 합니다
INSERT INTO style_images (style_category_id, image_url, image_name, description, display_order, is_active, created_at, updated_at) VALUES
-- 캐주얼 스타일 이미지들
(1, 'https://oq-bucket-01.s3.ap-northeast-2.amazonaws.com/style-images/casual-default-1.jpg', '캐주얼 기본 이미지 1', '편안한 티셔츠와 청바지 조합', 1, true, NOW(), NOW()),
(1, 'https://oq-bucket-01.s3.ap-northeast-2.amazonaws.com/style-images/casual-hoodie.jpg', '캐주얼 후디 스타일', '후디와 조거팬츠 조합', 2, true, NOW(), NOW()),
(1, 'https://oq-bucket-01.s3.ap-northeast-2.amazonaws.com/style-images/casual-sweater.jpg', '캐주얼 니트 스타일', '니트와 슬랙스 조합', 3, true, NOW(), NOW()),

-- 포멀 스타일 이미지들
(2, 'https://oq-bucket-01.s3.ap-northeast-2.amazonaws.com/style-images/formal-suit.jpg', '포멀 정장 스타일', '클래식 수트 조합', 1, true, NOW(), NOW()),
(2, 'https://oq-bucket-01.s3.ap-northeast-2.amazonaws.com/style-images/formal-blazer.jpg', '포멀 블레이저 스타일', '블레이저와 슬랙스 조합', 2, true, NOW(), NOW()),

-- 트렌디 스타일 이미지들
(3, 'https://oq-bucket-01.s3.ap-northeast-2.amazonaws.com/style-images/trendy-oversized.jpg', '트렌디 오버사이즈', '오버사이즈 셔츠 스타일', 1, true, NOW(), NOW()),
(3, 'https://oq-bucket-01.s3.ap-northeast-2.amazonaws.com/style-images/trendy-layered.jpg', '트렌디 레이어드', '레이어드 스타일링', 2, true, NOW(), NOW()),

-- 미니멀 스타일 이미지들
(4, 'https://oq-bucket-01.s3.ap-northeast-2.amazonaws.com/style-images/minimal-simple.jpg', '미니멀 심플', '깔끔한 단색 조합', 1, true, NOW(), NOW()),
(4, 'https://oq-bucket-01.s3.ap-northeast-2.amazonaws.com/style-images/minimal-monochrome.jpg', '미니멀 모노톤', '흑백 조합 스타일', 2, true, NOW(), NOW()),

-- 빈티지 스타일 이미지들
(5, 'https://oq-bucket-01.s3.ap-northeast-2.amazonaws.com/style-images/vintage-retro.jpg', '빈티지 레트로', '복고풍 아이템 조합', 1, true, NOW(), NOW()),

-- 스트릿 스타일 이미지들
(6, 'https://oq-bucket-01.s3.ap-northeast-2.amazonaws.com/style-images/street-urban.jpg', '스트릿 어반', '도시적인 스트릿 스타일', 1, true, NOW(), NOW())
ON DUPLICATE KEY UPDATE
image_name = VALUES(image_name),
description = VALUES(description),
updated_at = NOW();