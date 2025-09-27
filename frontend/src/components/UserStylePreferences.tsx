import { useState, useEffect } from 'react';
import type { StyleCategory } from '../types/api';
import StyleCategorySelector from './StyleCategorySelector';

interface UserStylePreferencesProps {
  userId?: number;
}

const UserStylePreferences = ({ userId }: UserStylePreferencesProps) => {
  const [currentPreferences, setCurrentPreferences] = useState<StyleCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const accessToken = localStorage.getItem("accessToken");

  useEffect(() => {
    fetchCurrentPreferences();
  }, [userId]);

  const fetchCurrentPreferences = async () => {
    if (!accessToken) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${BASE_URL}/api/styles/preferences/me`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        if (response.status === 404 || response.status === 403) {
          console.log('스타일 선호도 없음 또는 권한 없음 - 목업 데이터 사용');
          // 선호도가 설정되지 않은 경우 목업 데이터 사용
          const mockPreferences: StyleCategory[] = [
            {
              styleCategoryId: 4,
              categoryName: 'FORMAL',
              displayName: '포멀/비즈니스',
              description: '격식 있고 전문적인 스타일',
              isActive: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              styleImages: []
            },
            {
              styleCategoryId: 3,
              categoryName: 'OUTDOOR',
              displayName: '아웃도어/액티브',
              description: '활동적이고 실용적인 스타일',
              isActive: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              styleImages: []
            }
          ];
          setCurrentPreferences(mockPreferences);
          setLoading(false);
          return;
        }
        throw new Error('스타일 선호도 조회 실패');
      }

      const data = await response.json();
      console.log('받은 스타일 선호도 데이터:', data);

      // API 응답 구조에 따라 적절한 필드 사용
      const preferences = data.styleCategories || data.stylePreferences || [];
      console.log('설정할 preferences:', preferences);
      setCurrentPreferences(preferences);
    } catch (err) {
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다');
    } finally {
      setLoading(false);
    }
  };

  const handleEditComplete = (selectedCategories: number[]) => {
    setIsEditing(false);
    // 잠시 후 다시 조회 (API 응답을 기다림)
    setTimeout(() => {
      fetchCurrentPreferences();
    }, 500);
  };

  const handleStartEdit = () => {
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (isEditing) {
    return (
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold text-gray-900">스타일 선호도 변경</h3>
          <button
            onClick={handleCancelEdit}
            className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            취소
          </button>
        </div>
        <StyleCategorySelector
          onComplete={handleEditComplete}
          initialSelectedCategories={currentPreferences.map(cat => cat.styleCategoryId)}
          isEditMode={true}
        />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-900">내 스타일 선호도</h3>
        <button
          onClick={handleStartEdit}
          className="px-4 py-2 text-blue-600 border border-blue-600 rounded-md hover:bg-blue-50 transition-colors"
        >
          {currentPreferences.length > 0 ? '변경하기' : '설정하기'}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {currentPreferences.length === 0 ? (
        <div className="text-center py-8">
          <div className="text-gray-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <p className="text-gray-500 mb-4">아직 스타일 선호도가 설정되지 않았습니다.</p>
          <p className="text-sm text-gray-400">
            스타일 선호도를 설정하면 더 나은 맞춤형 추천을 받을 수 있습니다.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentPreferences.map((category) => (
            <div
              key={category.styleCategoryId}
              className="border border-gray-200 rounded-lg bg-gray-50 overflow-hidden"
            >
              {/* 스타일 이미지 */}
              {category.styleImages && category.styleImages.length > 0 ? (
                <div className="h-32 w-full">
                  <img
                    src={typeof category.styleImages[0] === 'string' ? category.styleImages[0] : category.styleImages[0].imageUrl}
                    alt={category.displayName}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      console.log('이미지 로드 실패:', typeof category.styleImages?.[0] === 'string' ? category.styleImages?.[0] : category.styleImages?.[0]?.imageUrl);
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              ) : (
                <div className="h-32 w-full bg-gray-200 flex items-center justify-center">
                  <span className="text-gray-400 text-sm">이미지 없음</span>
                </div>
              )}

              {/* 스타일 정보 */}
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{category.displayName}</h4>
                    {category.description && (
                      <p className="text-sm text-gray-600 mt-1">{category.description}</p>
                    )}
                  </div>
                  <div className="flex-shrink-0 ml-3">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserStylePreferences;