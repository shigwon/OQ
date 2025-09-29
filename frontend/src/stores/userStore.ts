import { create } from 'zustand';

interface UserState {
  userId: number | null;
  nickname: string | null;
  email: string | null;
  modelImg: string | null;

  setUser: (user: { userId: number; nickname: string; email: string; modelImg: string }) => void;
  clearUser: () => void;
}

const useUserStore = create<UserState>((set) => ({
  userId: null,
  nickname: null,
  email: null,
  modelImg: null,

  setUser: (user) =>
    set({
      userId: user.userId,
      nickname: user.nickname,
      email: user.email,
      modelImg: user.modelImg,
    }),

  clearUser: () =>
    set({
      userId: null,
      nickname: null,
      email: null,
      modelImg: null,
    }),
}));

export default useUserStore;
