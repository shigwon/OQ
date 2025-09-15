import { useState, useEffect } from 'react';
import type { StyleCategory, StylePreferenceRequest, StylePreferenceResponse } from '../types/api';

interface StyleCategorySelectorProps {
  onComplete: (selectedCategories: number[]) => void;
  onSkip?: () => void;
  initialSelectedCategories?: number[];
  isEditMode?: boolean; // 편집 모드인지 구분
}

const StyleCategorySelector = ({ onComplete, onSkip, initialSelectedCategories = [], isEditMode = false }: StyleCategorySelectorProps) => {
  const [styleCategories, setStyleCategories] = useState<StyleCategory[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<number[]>(initialSelectedCategories);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const accessToken = localStorage.getItem("accessToken");

  useEffect(() => {
    fetchStyleCategories();
  }, []);

  const fetchStyleCategories = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${BASE_URL}/api/styles/categories`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        },
      });

      if (!response.ok) {
        throw new Error('스타일 카테고리 불러오기 실패');
      }

      const categories: StyleCategory[] = await response.json();
      setStyleCategories(categories);
    } catch (err) {
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다');
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryToggle = (categoryId: number) => {
    setSelectedCategories(prev => 
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  const handleSubmit = async () => {
    if (selectedCategories.length === 0) {
      setError('최소 하나의 스타일을 선택해주세요');
      return;
    }

    if (!accessToken) {
      setError('로그인이 필요합니다');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      const requestData: StylePreferenceRequest = {
        stylePreferences: selectedCategories.map(id => ({ styleCategoryId: id }))
      };

      // 편집 모드에서는 PUT, 새로 설정할 때는 POST 사용
      const endpoint = isEditMode
        ? `${BASE_URL}/api/styles/preferences`
        : `${BASE_URL}/api/styles/preferences/survey`;
      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(endpoint, {
        method: method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        throw new Error('스타일 선호도 저장 실패');
      }

      const result = await response.json();
      console.log('스타일 선호도 저장 결과:', result); // 디버깅용
      if (result.isCompleted) {
        onComplete(selectedCategories);
      } else {
        setError(result.message || '스타일 선호도 저장에 실패했습니다');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">스타일 카테고리를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {isEditMode ? '스타일 선호도 변경' : '선호하는 스타일을 선택해주세요'}
          </h1>
          <p className="text-gray-600">
            {isEditMode
              ? '변경하고 싶은 스타일을 선택하고 저장해주세요.'
              : '여러 개의 스타일을 선택할 수 있습니다. 선택한 스타일을 바탕으로 맞춤형 추천을 받으실 수 있습니다.'
            }
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {styleCategories.map((category) => (
            <div
              key={category.styleCategoryId}
              className={`
                relative cursor-pointer rounded-lg border-2 transition-all duration-200 hover:shadow-lg
                ${selectedCategories.includes(category.styleCategoryId)
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 bg-white hover:border-gray-300'
                }
              `}
              onClick={() => handleCategoryToggle(category.styleCategoryId)}
            >
              <div className="p-6">
                {selectedCategories.includes(category.styleCategoryId) && (
                  <div className="absolute top-2 right-2">
                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                )}
                
                {category.styleImages && category.styleImages.length > 0 ? (
                  <div className="mb-4">
                    <img
                      src={category.styleImages[0].imageUrl}
                      alt={category.displayName}
                      className="w-full h-48 object-cover rounded-md"
                      onError={(e) => {
                        console.log('이미지 로드 실패:', category.styleImages?.[0]?.imageUrl);
                        e.currentTarget.style.display = 'none';
                        e.currentTarget.parentElement!.style.display = 'none';
                      }}
                    />
                  </div>
                ) : (
                  <div className="mb-4">
                    <div className="w-full h-48 bg-gray-200 rounded-md flex items-center justify-center">
                      <span className="text-gray-400">이미지 없음</span>
                    </div>
                  </div>
                )}

                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {category.displayName}
                </h3>
                
                {category.description && (
                  <p className="text-gray-600 text-sm">
                    {category.description}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="text-center">
          <div className="mb-4">
            <p className="text-gray-600">
              선택된 스타일: <span className="font-semibold text-blue-600">{selectedCategories.length}개</span>
            </p>
          </div>
          
          <div className="flex justify-center gap-4">
            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="px-6 py-3 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                나중에 설정하기
              </button>
            )}
            
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || selectedCategories.length === 0}
              className={`
                px-8 py-3 rounded-lg font-medium transition-colors
                ${selectedCategories.length === 0 || submitting
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
                }
              `}
            >
              {submitting ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  저장 중...
                </div>
              ) : (
                isEditMode ? '변경사항 저장' : '선택 완료'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StyleCategorySelector;