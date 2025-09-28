# 스타일 선호도 API 가이드 v3.0 (최종 단순화)

## 개요
사용자의 패션 스타일 선호도를 관리하는 API입니다. 6가지 스타일 카테고리 중 다중 선택이 가능합니다. 각 스타일 카테고리는 여러 개의 대표 이미지를 가질 수 있어 사용자가 시각적으로 스타일을 선택할 수 있습니다. **단순하게 선택/미선택만 가능**합니다.

## 스타일 카테고리
- **CASUAL** (캐주얼): 편안하고 일상적인 스타일
- **STREET** (스트릿): 개성 있고 트렌디한 스타일  
- **OUTDOOR** (아웃도어/액티브): 활동적이고 실용적인 스타일
- **FORMAL** (포멀/비즈니스): 격식 있고 전문적인 스타일
- **SPORTY** (스포티): 운동복 기반의 스타일
- **MODERN** (모던): 세련되고 현대적인 스타일

## 주요 API 엔드포인트

### 1. 스타일 카테고리 조회 (이미지 포함)
```http
GET /api/styles/categories
```
**응답 예시:**
```json
[
    {
        "styleCategoryId": 1,
        "categoryName": "CASUAL",
        "displayName": "캐주얼",
        "description": "편안하고 일상적인 스타일",
        "isActive": true,
        "styleImages": [
            {
                "styleImageId": 1,
                "imageUrl": "/assets/styles/casual-style-1.jpg",
                "imageName": "캐주얼 스타일 1",
                "description": "편안한 일상 룩",
                "displayOrder": 0
            }
        ]
    }
]
```

### 2. 스타일 선호도 설정 (스타일 조사)
```http
POST /api/styles/preferences/survey
Authorization: Bearer {JWT_TOKEN}
Content-Type: application/json
```
**요청 예시:**
```json
{
    "stylePreferences": [
        {
            "styleCategoryId": 1
        },
        {
            "styleCategoryId": 2
        },
        {
            "styleCategoryId": 6
        }
    ]
}
```

### 3. 내 스타일 선호도 조회
```http
GET /api/styles/preferences/me
Authorization: Bearer {JWT_TOKEN}
```

### 4. 스타일 선호도 추가
```http
POST /api/styles/preferences/add?styleCategoryId=1
Authorization: Bearer {JWT_TOKEN}
```

### 5. 스타일 선호도 제거
```http
DELETE /api/styles/preferences/{styleCategoryId}
Authorization: Bearer {JWT_TOKEN}
```

### 6. 스타일 선호도 설정 상태 확인
```http
GET /api/styles/preferences/me/status
Authorization: Bearer {JWT_TOKEN}
```

### 7. 스타일 카테고리별 이미지 조회
```http
GET /api/styles/categories/{categoryId}/images
```

### 8. 모든 스타일 이미지 조회
```http
GET /api/styles/images
```

### 9. 스타일 이미지 추가 (관리자)
```http
POST /api/styles/categories/{categoryId}/images/url
Authorization: Bearer {JWT_TOKEN}
```
**요청 파라미터:**
- `imageUrl`: 이미지 URL (필수)
- `imageName`: 이미지 이름 (선택)
- `description`: 이미지 설명 (선택)
- `displayOrder`: 표시 순서 (선택)

### 10. 스타일 이미지 삭제 (관리자)
```http
DELETE /api/styles/images/{imageId}
Authorization: Bearer {JWT_TOKEN}
```

## 사용 시나리오

### 1. 회원가입 후 첫 번째 스타일 설정
```javascript
// 1. 스타일 카테고리 목록 조회
const categories = await fetch('/api/styles/categories');

// 2. 사용자가 선택한 스타일로 선호도 설정
const preferences = {
    stylePreferences: [
        { styleCategoryId: 1 },  // 캐주얼
        { styleCategoryId: 2 },  // 스트릿  
        { styleCategoryId: 6 }   // 모던
    ]
};

const result = await fetch('/api/styles/preferences/survey', {
    method: 'POST',
    headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json'
    },
    body: JSON.stringify(preferences)
});
```

### 2. AI 채팅 시 스타일 정보 활용
```javascript
// 사용자의 선택된 스타일 조회
const userStyles = await fetch('/api/styles/preferences/me', {
    headers: { 'Authorization': 'Bearer ' + token }
});

// AI에게 "캐주얼, 스트릿, 모던 스타일을 선호하는 사용자"라는 정보 전달
```

### 3. 스타일 변경/추가
```javascript
// 새로운 스타일 추가
await fetch('/api/styles/preferences/add?styleCategoryId=3', {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + token }
});

// 특정 스타일 제거
await fetch('/api/styles/preferences/2', {
    method: 'DELETE',
    headers: { 'Authorization': 'Bearer ' + token }
});
```

## 제약 사항
- **최소 1개 이상의 스타일 필수 선택** (완전 초기화 불가)
- 최대 6개 스타일까지 선택 가능 (모든 카테고리 선택 가능)
- 마지막 남은 스타일은 삭제 불가
- **단순한 선택/미선택만 지원** (복잡한 레벨이나 우선순위 없음)

## 데이터베이스 구조
- **style_categories**: 스타일 카테고리 기본 정보
- **style_images**: 스타일 카테고리별 대표 이미지
- **user_style_preferences**: 사용자별 스타일 선호도 정보

## 활용 방안
1. **시각적 스타일 선택**: 이미지 기반 스타일 선호도 조사
2. **개인화 추천**: 선호 스타일 기반 옷 추천
3. **AI 채팅**: 사용자 스타일 정보를 AI에게 컨텍스트 제공
4. **사용자 분석**: 스타일 트렌드 분석
5. **상품 필터링**: 선호 스타일 기반 상품 검색
6. **스타일 이미지 갤러리**: 각 스타일별 대표 이미지 전시

## v3.0 주요 업데이트 (최종 단순화)
- ✅ **모든 복잡한 기능 제거** - 선택/미선택만 가능
- ✅ **주요 스타일(isPrimary) 기능 제거** - 모든 선택이 동일
- ✅ **선호도 레벨(1-5) 제거** - 단순화
- ✅ **스타일별 이미지 시스템** 추가
- ✅ **최소 1개 스타일 필수 선택** 검증 로직
- ✅ **이미지 관리 API** (관리자용)
- ✅ **시각적 스타일 선택** 지원
- ✅ **자동 기본 이미지 초기화**