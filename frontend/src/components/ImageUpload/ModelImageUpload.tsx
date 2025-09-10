import React, { useState, useCallback } from 'react';
import { imageService } from '../../services/imageService';
import type { ImageUploadResponse } from '../../types/api';

interface ModelImageUploadProps {
  currentImageUrl?: string;
  onUploadSuccess: (imageUrl: string) => void;
  onUploadError: (error: string) => void;
  className?: string;
}

export const ModelImageUpload: React.FC<ModelImageUploadProps> = ({
  currentImageUrl,
  onUploadSuccess,
  onUploadError,
  className = ''
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const handleFileUpload = useCallback(async (file: File) => {
    // 파일 유효성 검사
    if (!file.type.startsWith('image/')) {
      onUploadError('이미지 파일만 업로드 가능합니다.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) { // 10MB
      onUploadError('파일 크기는 10MB를 초과할 수 없습니다.');
      return;
    }

    setIsUploading(true);
    try {
      const response: ImageUploadResponse = await imageService.uploadModelImage(file);
      if (response.imageUrl) {
        onUploadSuccess(response.imageUrl);
      }
    } catch (error) {
      onUploadError(error instanceof Error ? error.message : '이미지 업로드 중 오류가 발생했습니다.');
    } finally {
      setIsUploading(false);
    }
  }, [onUploadSuccess, onUploadError]);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  }, [handleFileUpload]);

  const handleDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setDragActive(false);
    
    const file = event.dataTransfer.files[0];
    if (file) {
      handleFileUpload(file);
    }
  }, [handleFileUpload]);

  const handleDrag = useCallback((event: React.DragEvent) => {
    event.preventDefault();
  }, []);

  const handleDragIn = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setDragActive(true);
  }, []);

  const handleDragOut = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setDragActive(false);
  }, []);

  const handleDeleteImage = useCallback(async () => {
    if (!currentImageUrl) return;
    
    setIsUploading(true);
    try {
      await imageService.deleteModelImage();
      onUploadSuccess(''); // 빈 문자열로 이미지 제거
    } catch (error) {
      onUploadError(error instanceof Error ? error.message : '이미지 삭제 중 오류가 발생했습니다.');
    } finally {
      setIsUploading(false);
    }
  }, [currentImageUrl, onUploadSuccess, onUploadError]);

  const handleSetMannequin = useCallback(async (type: 'male' | 'female') => {
    setIsUploading(true);
    try {
      const response: ImageUploadResponse = await imageService.setDefaultMannequin(type);
      if (response.imageUrl) {
        onUploadSuccess(response.imageUrl);
      }
    } catch (error) {
      onUploadError(error instanceof Error ? error.message : '기본 마네킹 설정 중 오류가 발생했습니다.');
    } finally {
      setIsUploading(false);
    }
  }, [onUploadSuccess, onUploadError]);

  return (
    <div className={`space-y-4 ${className}`}>
      {/* 현재 이미지 미리보기 */}
      {currentImageUrl && (
        <div className="flex flex-col items-center space-y-2">
          <img
            src={currentImageUrl}
            alt="Current model"
            className="w-40 h-60 object-cover rounded-lg border-2 border-gray-200"
          />
          <button
            onClick={handleDeleteImage}
            disabled={isUploading}
            className="px-4 py-2 text-red-600 border border-red-600 rounded hover:bg-red-50 disabled:opacity-50"
          >
            이미지 삭제
          </button>
        </div>
      )}

      {/* 드래그 앤 드롭 업로드 영역 */}
      <div
        className={`
          border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
          ${dragActive ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-gray-400'}
          ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}
        `}
        onDrop={handleDrop}
        onDragOver={handleDrag}
        onDragEnter={handleDragIn}
        onDragLeave={handleDragOut}
        onClick={() => !isUploading && document.getElementById('fileInput')?.click()}
      >
        <input
          id="fileInput"
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          disabled={isUploading}
          className="hidden"
        />
        
        {isUploading ? (
          <div className="space-y-2">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
            <p className="text-gray-600">업로드 중...</p>
          </div>
        ) : (
          <div className="space-y-2">
            <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
              <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="text-gray-600">
              <p className="text-lg font-medium">전신 사진을 업로드하세요</p>
              <p className="text-sm">드래그하여 올리거나 클릭해서 파일을 선택하세요</p>
              <p className="text-xs text-gray-400 mt-1">JPG, PNG 형식, 최대 10MB</p>
            </div>
          </div>
        )}
      </div>

      {/* 기본 마네킹 설정 옵션 */}
      <div className="space-y-3">
        <h3 className="text-sm font-medium text-gray-700">또는 기본 마네킹 사용:</h3>
        <div className="flex space-x-4">
          <button
            onClick={() => handleSetMannequin('male')}
            disabled={isUploading}
            className="flex-1 px-4 py-3 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 disabled:opacity-50 transition-colors"
          >
            남성 마네킹
          </button>
          <button
            onClick={() => handleSetMannequin('female')}
            disabled={isUploading}
            className="flex-1 px-4 py-3 bg-pink-100 text-pink-700 rounded-lg hover:bg-pink-200 disabled:opacity-50 transition-colors"
          >
            여성 마네킹
          </button>
        </div>
      </div>

      {/* 보안 안내 */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
        <div className="flex items-start space-x-2">
          <svg className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <div>
            <p className="font-medium">개인정보 보호</p>
            <p>업로드된 이미지는 암호화되어 안전하게 저장되며, 가상 피팅을 위해서만 사용됩니다.</p>
          </div>
        </div>
      </div>
    </div>
  );
};