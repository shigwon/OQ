-- noinspection SqlNoDataSourceInspectionForFile

-- 기본 스타일 카테고리 및 이미지 데이터 초기화 스크립트

-- 스타일 카테고리 추가
INSERT INTO style_categories (style_category_id, category_name, display_name, description, is_active, created_at, updated_at)
VALUES
(1, 'CASUAL', '캐주얼', '일상적이고 편안한 분위기의 가장 범용적으로 활용되는 스타일. 격식을 차리지 않는 차림으로 생활전반에 걸쳐 입기에 부담이 되지 않고 적절한 옷입니다. 데님, 티셔츠, 후디, 스니커즈 등 활동성 중심이며 컬러는 밝거나 무난한 톤이 많습니다. 핏은 세미 오버핏, 오버핏이 특징입니다. 대표 조합: 체크셔츠+청바지/면바지, 프린팅 티셔츠+청바지/면바지/스웻팬츠, 후디+청바지/면바지/스웻팬츠, 맨투맨+청바지/면바지/스웻팬츠', 1, '2025-09-13 05:38:18.675937', '2025-09-20 08:38:29.000000'),
(2, 'STREET', '스트릿', '힙합, 스케이트와 같은 개성이 강한 스타일. 오버사이즈, 그래픽, 로고 플레이, 카고 디테일, 워싱 등 스트릿한 디테일이 들어가는 것이 특징입니다. 와이드한 핏이 큰 특징이며 모자나 가방을 빈티지하게 가져가는 추세입니다. 밀리터리 패턴도 자주 활용됩니다. 대표 조합: 티셔츠+반바지/청바지/면바지(카고디테일), 바람막이+나일론 팬츠/반바지, 후디+청바지/면바지(카고디테일)/반바지', 1, '2025-09-13 05:38:18.679306', '2025-09-20 08:38:29.000000'),
(3, 'OUTDOOR', '아웃도어/액티브', '활동적이고 실용적인 스타일', 1, '2025-09-13 05:38:18.681558', '2025-09-13 05:38:18.681559'),
(4, 'FORMAL', '포멀', '격식 있고 단정한 느낌으로 직장, 행사, 통상적으로 격식을 차려야하는 상황에 적합한 스타일. 수트, 셔츠, 구두, 타이 등 포멀을 나타내는 구조적 아이템이 중심이 됩니다. 레귤러하고 딱 맞는 핏과 카라 디테일이 중요하며 딥 네이비, 블랙, 그레이, 화이트, 딥 브라운 컬러를 주로 사용합니다. 대표 조합: 수트+슬랙스+로퍼, 블레이저+슬랙스+구두', 1, '2025-09-13 05:38:18.684100', '2025-09-20 08:38:29.000000'),
(5, 'SPORTY', '스포티', '운동복 기반의 스타일', 1, '2025-09-13 05:38:18.686341', '2025-09-13 05:38:18.686343'),
(6, 'MODERN', '모던', '세련되고 현대적인 스타일', 1, '2025-09-13 05:38:18.688525', '2025-09-13 05:38:18.688526'),
(7, 'minimal', '미니멀', '단순함과 절제를 강조하며 불필요한 색과 디테일을 배제한 스타일. 모노톤, 무채색, 톤온톤의 간결한 실루엣이 특징입니다. 대표적인 브랜드로는 COS가 있으며 고급소재를 사용합니다. 핏은 레귤러 또는 세미 오버핏입니다. 대표 조합: 셔츠+슬랙스/청바지, 가디건+슬랙스/청바지/면바지, 니트+면바지/슬랙스, 자켓+면바지/슬랙스/청바지', 1, '2025-09-20 08:38:29.000000', '2025-09-20 08:38:29.000000')
    ON DUPLICATE KEY UPDATE
                         category_name = VALUES(category_name),
                         display_name = VALUES(display_name),
                         description = VALUES(description),
                         is_active = VALUES(is_active),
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