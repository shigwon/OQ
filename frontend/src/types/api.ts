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

export interface StyleImage {
  styleImageId: number;
  styleCategoryId: number;
  imageName: string;
  imageUrl: string;
  description?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StyleCategory {
  styleCategoryId: number;
  categoryName: string;
  displayName: string;
  description: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  styleImages?: StyleImage[] | string[];
}

export interface UserStylePreference {
  preferenceId: number;
  userId: number;
  styleCategoryId: number;
  categoryName: string;
  displayName: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface StylePreferenceRequest {
  stylePreferences: {
    styleCategoryId: number;
  }[];
}

export interface StylePreferenceResponse {
  userId: number;
  preferences: UserStylePreference[];
  totalCount: number;
  isCompleted: boolean;
}