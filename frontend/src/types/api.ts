export interface ImageUploadResponse {
  imageUrl?: string;
  message: string;
}

export interface ApiError {
  message: string;
  status?: number;
}

export interface User {
  userId: number;
  loginId: string;
  nickName: string;
  name: string;
  birth?: string;
  email: string;
  phone?: string;
  address?: string;
  role: string;
  modelImg?: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}