-- 기존의 잘못된 이미지 URL들을 플레이스홀더 이미지로 수정하는 스크립트

-- casual 스타일 이미지 수정
UPDATE style_images
SET image_url = 'https://via.placeholder.com/400x400/87CEEB/FFFFFF?text=Casual+Style',
    updated_at = NOW()
WHERE image_url = '/assets/styles/casual-default.jpg';

-- street 스타일 이미지 수정
UPDATE style_images
SET image_url = 'https://via.placeholder.com/400x400/FF6347/FFFFFF?text=Street+Style',
    updated_at = NOW()
WHERE image_url = '/assets/styles/street-default.jpg';

-- outdoor 스타일 이미지 수정
UPDATE style_images
SET image_url = 'https://via.placeholder.com/400x400/32CD32/FFFFFF?text=Outdoor+Style',
    updated_at = NOW()
WHERE image_url = '/assets/styles/outdoor-default.jpg';

-- formal 스타일 이미지 수정
UPDATE style_images
SET image_url = 'https://via.placeholder.com/400x400/2F4F4F/FFFFFF?text=Formal+Style',
    updated_at = NOW()
WHERE image_url = '/assets/styles/formal-default.jpg';

-- sporty 스타일 이미지 수정
UPDATE style_images
SET image_url = 'https://via.placeholder.com/400x400/FF4500/FFFFFF?text=Sporty+Style',
    updated_at = NOW()
WHERE image_url = '/assets/styles/sporty-default.jpg';

-- modern 스타일 이미지 수정
UPDATE style_images
SET image_url = 'https://via.placeholder.com/400x400/708090/FFFFFF?text=Modern+Style',
    updated_at = NOW()
WHERE image_url = '/assets/styles/modern-default.jpg';

-- 기타 모든 /assets/styles/ 경로 수정
UPDATE style_images
SET image_url = 'https://via.placeholder.com/400x400/A9A9A9/FFFFFF?text=Default+Style',
    updated_at = NOW()
WHERE image_url LIKE '/assets/styles/%';

-- 수정된 결과 확인
SELECT
    si.style_image_id,
    sc.category_name,
    si.image_name,
    si.image_url,
    si.is_active
FROM style_images si
JOIN style_categories sc ON si.style_category_id = sc.style_category_id
WHERE si.is_active = true
ORDER BY sc.category_name, si.display_order;