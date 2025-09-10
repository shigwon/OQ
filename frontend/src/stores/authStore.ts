import { create } from 'zustand';

// API 응답 구조와 일치하도록 인터페이스를 재정의합니다.
interface User {
  userId: number;
  loginId: string;
  nickName: string;
  name: string;
  birth: string;
  email: string;
  phone: string;
  address: string;
  gender: string;
  role: string;
  modelImg: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

// 전체 API 응답을 위한 인터페이스입니다.
interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  accessTokenExpiresIn: number;
  refreshTokenExpiresIn: number;
  user: User;
}

// Zustand 스토어의 상태를 정의하는 인터페이스입니다.
interface AuthState {
  isEmailVerified: boolean;
  isSubmitting: boolean;
  error: string | null;
  isLoggedIn: boolean; // 로그인 상태 여부
  accessToken: string | null; // 액세스 토큰
  refreshToken: string | null; // 리프레시 토큰
  user: User | null; // ✅ 사용자 정보를 저장할 상태 추가

  setIsEmailVerified: (isVerified: boolean) => void;
  setSubmitting: (isSubmitting: boolean) => void;
  setError: (error: string | null) => void;
  resetUIState: () => void;
  login: (authData: AuthResponse) => void; // ✅ 로그인 데이터를 한 번에 받도록 수정
  logout: () => void; // 로그아웃 기능
}

const useAuthStore = create<AuthState>((set) => ({
  isEmailVerified: false,
  isSubmitting: false,
  error: null,
  isLoggedIn: false,
  accessToken: null,
  refreshToken: null,
  user: null, // ✅ 초기 상태는 null

  setIsEmailVerified: (isVerified) => set({ isEmailVerified: isVerified }),
  setSubmitting: (isSubmitting) => set({ isSubmitting }),
  setError: (error) => set({ error }),
  resetUIState: () => set({ isEmailVerified: false, isSubmitting: false, error: null }),
  login: (authData) =>
    set({
      isLoggedIn: true,
      accessToken: authData.accessToken,
      refreshToken: authData.refreshToken,
      user: authData.user,
    }),
  logout: () => set({ isLoggedIn: false, accessToken: null, refreshToken: null, user: null }),
}));

export default useAuthStore;