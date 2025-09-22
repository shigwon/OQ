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
  isInitialized: boolean; // 초기화 완료 여부

  setIsEmailVerified: (isVerified: boolean) => void;
  setSubmitting: (isSubmitting: boolean) => void;
  setError: (error: string | null) => void;
  resetUIState: () => void;
  login: (authData: AuthResponse) => void; // ✅ 로그인 데이터를 한 번에 받도록 수정
  logout: () => void; // 로그아웃 기능
  initializeFromToken: () => Promise<void>; // 토큰으로부터 사용자 정보 초기화
  updateUserModelImage: (imageUrl: string) => void; // 사용자 모델 이미지 업데이트
}

const useAuthStore = create<AuthState>((set, get) => ({
  isEmailVerified: false,
  isSubmitting: false,
  error: null,
  isLoggedIn: false,
  accessToken: null,
  refreshToken: null,
  user: null, // ✅ 초기 상태는 null
  isInitialized: false,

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
  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    localStorage.removeItem('rememberedPassword');
    localStorage.setItem('autoLogin', 'false');
    set({ isLoggedIn: false, accessToken: null, refreshToken: null, user: null, isInitialized: true });
  },

  initializeFromToken: async () => {
    const token = localStorage.getItem('accessToken');
    if (!token) {
      set({ isInitialized: true });
      return;
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/users/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const user = await response.json();
        set({
          isLoggedIn: true,
          accessToken: token,
          refreshToken: localStorage.getItem('refreshToken'),
          user: user,
          isInitialized: true,
        });
      } else {
        // 토큰이 유효하지 않으면 로그아웃
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        set({ isLoggedIn: false, accessToken: null, refreshToken: null, user: null, isInitialized: true });
      }
    } catch (error) {
      console.error('토큰으로부터 사용자 정보 초기화 실패:', error);
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      set({ isLoggedIn: false, accessToken: null, refreshToken: null, user: null, isInitialized: true });
    }
  },

  updateUserModelImage: (imageUrl) => {
    const currentUser = get().user;
    if (currentUser) {
      set({
        user: {
          ...currentUser,
          modelImg: imageUrl,
        },
      });
    }
  },
}));

export default useAuthStore;