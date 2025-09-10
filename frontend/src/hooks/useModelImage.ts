import { useState, useCallback } from 'react';
import { imageService } from '../services/imageService';
import type { ImageUploadResponse } from '../types/api';

interface UseModelImageReturn {
  imageUrl: string;
  isLoading: boolean;
  error: string | null;
  uploadImage: (file: File) => Promise<void>;
  deleteImage: () => Promise<void>;
  setDefaultMannequin: (type: 'male' | 'female') => Promise<void>;
  setImageUrl: (url: string) => void;
  clearError: () => void;
}

export const useModelImage = (initialImageUrl = ''): UseModelImageReturn => {
  const [imageUrl, setImageUrl] = useState(initialImageUrl);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadImage = useCallback(async (file: File) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response: ImageUploadResponse = await imageService.uploadModelImage(file);
      if (response.imageUrl) {
        setImageUrl(response.imageUrl);
      } else {
        throw new Error(response.message || '이미지 업로드에 실패했습니다.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '이미지 업로드 중 오류가 발생했습니다.';
      setError(errorMessage);
      throw err; // 컴포넌트에서 추가 처리 가능하도록 에러 전파
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteImage = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      await imageService.deleteModelImage();
      setImageUrl('');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '이미지 삭제 중 오류가 발생했습니다.';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const setDefaultMannequin = useCallback(async (type: 'male' | 'female') => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response: ImageUploadResponse = await imageService.setDefaultMannequin(type);
      if (response.imageUrl) {
        setImageUrl(response.imageUrl);
      } else {
        throw new Error(response.message || '기본 마네킹 설정에 실패했습니다.');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : '기본 마네킹 설정 중 오류가 발생했습니다.';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    imageUrl,
    isLoading,
    error,
    uploadImage,
    deleteImage,
    setDefaultMannequin,
    setImageUrl,
    clearError,
  };
};