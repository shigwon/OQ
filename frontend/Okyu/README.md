## 🛠️ 기술 스택

### 1. TypeScript
- **설명**: JavaScript의 상위 집합으로 정적 타입 검사를 제공하는 프로그래밍 언어
- **장점**: 컴파일 타임에 오류를 발견할 수 있어 더 안정적인 코드 작성 가능
- **사용 목적**: 타입 안정성과 개발자 경험 향상

### 2. React
- **설명**: 사용자 인터페이스를 구축하기 위한 JavaScript 라이브러리
- **특징**: 컴포넌트 기반 아키텍처, 가상 DOM, 단방향 데이터 플로우
- **사용 목적**: 재사용 가능한 UI 컴포넌트 개발

### 3. Zustand
- **설명**: React를 위한 경량 상태 관리 라이브러리
- **특징**: 보일러플레이트 코드 최소화, TypeScript 지원, 간단한 API
- **사용 목적**: 전역 상태 관리 및 컴포넌트 간 데이터 공유

### 4. Tailwind CSS
- **설명**: 유틸리티 우선 CSS 프레임워크
- **특징**: 빠른 스타일링, 반응형 디자인, 커스터마이징 가능
- **사용 목적**: 빠르고 일관된 UI 스타일링

### 5. Vite
- **설명**: 빠른 빌드 도구와 개발 서버
- **특징**: ES 모듈 기반, HMR(Hot Module Replacement), 빠른 빌드 속도
- **사용 목적**: 개발 환경 최적화 및 빌드 성능 향상

### 6. React Router
- **설명**: React 애플리케이션을 위한 클라이언트 사이드 라우팅 라이브러리
- **특징**: 선언적 라우팅, 중첩 라우팅, 코드 스플리팅 지원
- **사용 목적**: SPA(Single Page Application) 라우팅 관리

## 🚀 시작하기

### 설치
```bash
npm install
```

### 개발 서버 실행
```bash
npm run dev
```

### 빌드
```bash
npm run build
```

## 🔧 ESLint 설정 가이드

### 1. 기본 ESLint 실행
```bash
# 코드 검사 실행
npm run lint

# 자동 수정 가능한 오류 수정
npm run lint -- --fix
```

### 2. 추가 플러그인 설치 (선택사항)
더 엄격한 React 코드 검사를 원한다면:
```bash
npm install -D eslint-plugin-react-x eslint-plugin-react-dom
```

### 3. TypeScript 타입 검사 활성화
`eslint.config.js` 파일 수정:
```js
export default tseslint.config([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      ...tseslint.configs.recommendedTypeChecked, // 타입 검사 활성화
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
])
```

### 4. VS Code 자동 수정 설정
`.vscode/settings.json` 파일 생성:
```json
{
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  }
}
```

### 5. 일반적인 오류 해결
- **사용하지 않는 변수**: 변수명 앞에 `_` 추가 또는 삭제
- **빈 함수**: `// eslint-disable-next-line` 주석 추가
- **any 타입**: 구체적인 타입 지정

##추후 추가 해야할 것들

- axios instance활용하여 api 통합관리
- router 활용 경로관리
- 절대 경로 및 api 환경변수 설정