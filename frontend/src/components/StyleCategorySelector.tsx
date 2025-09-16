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

  // S3 이미지의 presigned URL을 가져오는 함수
  const getPresignedUrl = async (imageKey: string): Promise<string | null> => {
    try {
      const response = await fetch('/api/styles/images/presigned-url', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        },
        body: JSON.stringify({ imageKey }),
      });

      if (response.ok) {
        const data = await response.json();
        return data.presignedUrl;
      }
    } catch (error) {
      console.log('Presigned URL 가져오기 실패:', error);
    }
    return null;
  };

  const fetchStyleCategories = async () => {
    try {
      setLoading(true);
      // 프록시를 통해 API 호출
      const response = await fetch('/api/styles/categories', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        },
      });

      if (!response.ok) {
        console.error('스타일 카테고리 API 호출 실패:', response.status, response.statusText);
        throw new Error(`API 호출 실패: ${response.status}`);
      }

      const categories: StyleCategory[] = await response.json();
      console.log('받아온 카테고리 데이터:', categories);

      // 각 카테고리에 대해 개별적으로 이미지 데이터를 가져오기 (관리자 페이지와 동일한 방식)
      const categoriesWithImages = await Promise.all(
        categories.map(async (category) => {
          try {
            const imageResponse = await fetch(`/api/styles/categories/${category.styleCategoryId}/images`, {
              method: 'GET',
              headers: {
                'Content-Type': 'application/json',
                ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
              },
            });

            if (imageResponse.ok) {
              const images = await imageResponse.json();
              console.log(`${category.displayName} 이미지 데이터:`, images);
              return {
                ...category,
                styleImages: images
              };
            } else {
              console.warn(`${category.displayName} 이미지 로드 실패:`, imageResponse.status);
              return category;
            }
          } catch (error) {
            console.warn(`${category.displayName} 이미지 로드 중 오류:`, error);
            return category;
          }
        })
      );

      setStyleCategories(categoriesWithImages);
    } catch (err) {
      console.error('스타일 카테고리 조회 오류:', err);
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다');
      setStyleCategories([]); // 빈 배열로 설정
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
        ? '/api/styles/preferences'
        : '/api/styles/preferences/survey';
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
    <div className="min-h-screen bg-gray-50 py-4 px-4">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {isEditMode ? '스타일 선호도 변경' : '선호하는 스타일을 선택해주세요'}
          </h1>
          <p className="text-sm text-gray-600">
            {isEditMode
              ? '변경하고 싶은 스타일을 선택하고 저장해주세요.'
              : '여러 개의 스타일을 선택할 수 있습니다.'
            }
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 mb-6">
          {styleCategories.map((category) => (
            <div
              key={category.styleCategoryId}
              className={`
                relative cursor-pointer rounded-xl border-2 transition-all duration-200 hover:shadow-lg
                ${selectedCategories.includes(category.styleCategoryId)
                  ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-blue-100 shadow-lg'
                  : 'border-gray-300 bg-white hover:border-gray-400'
                }
              `}
              onClick={() => handleCategoryToggle(category.styleCategoryId)}
            >
              <div className="p-3">
                {selectedCategories.includes(category.styleCategoryId) && (
                  <div className="absolute -top-2 -right-2 z-10">
                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center shadow-lg animate-bounce">
                      <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                )}

                {category.styleImages && category.styleImages.length > 0 ? (
                  <div className="mb-3">
                    {category.styleImages.length > 1 ? (
                      <div className="relative">
                        <div className="overflow-x-auto scrollbar-hide">
                          <div className="flex space-x-3 pb-2">
                            {category.styleImages.map((image, index) => {
                              // HTML 엔티티를 디코딩
                              const decodedUrl = image.imageUrl
                                .replace(/&amp;/g, '&')
                                .replace(/&lt;/g, '<')
                                .replace(/&gt;/g, '>')
                                .replace(/&quot;/g, '"')
                                .replace(/&#039;/g, "'");

                              // 무한 루프 방지를 위한 플래그
                              let errorHandled = false;

                              const handleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
                                if (errorHandled) return; // 이미 처리된 경우 무시
                                errorHandled = true;

                                const target = e.currentTarget as HTMLImageElement;
                                console.log('이미지 로드 실패:', decodedUrl);

                                // 기본 이미지로 대체 (무한 루프 방지)
                                target.src = `https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?w=400&h=400&fit=crop`;
                                target.onerror = null; // 에러 핸들러 제거
                              };

                              const handleImageLoad = () => {
                                console.log('이미지 로딩 성공:', decodedUrl);
                              };

                              return (
                                <div key={image.styleImageId} className="flex-shrink-0">
                                  <div
                                    className={`
                                      rounded-lg overflow-hidden shadow-md transition-all duration-300
                                      ${selectedCategories.includes(category.styleCategoryId)
                                        ? 'brightness-110 ring-2 ring-blue-400'
                                        : 'hover:scale-105'
                                      }
                                    `}
                                    style={{ width: '128px', height: '128px' }}
                                  >
                                    <img
                                      src={decodedUrl}
                                      alt={`${category.displayName} ${index + 1}`}
                                      className="w-full h-full object-cover"
                                      style={{ width: '128px', height: '128px' }}
                                      onError={handleImageError}
                                      onLoad={handleImageLoad}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        <div className="text-center mt-2 text-xs text-gray-500">
                          <span>{category.styleImages.length}개 스타일 ←→</span>
                        </div>
                      </div>
                    ) : (
                      <div className="relative">
                        {(() => {
                          const singleImageUrl = category.styleImages[0].imageUrl
                            .replace(/&amp;/g, '&')
                            .replace(/&lt;/g, '<')
                            .replace(/&gt;/g, '>')
                            .replace(/&quot;/g, '"')
                            .replace(/&#039;/g, "'");

                          // 무한 루프 방지를 위한 플래그
                          let singleErrorHandled = false;

                          const handleSingleImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
                            if (singleErrorHandled) return; // 이미 처리된 경우 무시
                            singleErrorHandled = true;

                            const target = e.currentTarget as HTMLImageElement;
                            console.log('이미지 로드 실패:', singleImageUrl);

                            // 기본 이미지로 대체 (무한 루프 방지)
                            target.src = 'https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?w=400&h=400&fit=crop';
                            target.onerror = null; // 에러 핸들러 제거
                          };

                          const handleSingleImageLoad = () => {
                            console.log('이미지 로딩 성공:', singleImageUrl);
                          };

                          return (
                            <div className="flex justify-center">
                              <div
                                className={`
                                  rounded-lg overflow-hidden shadow-md transition-all duration-300
                                  ${selectedCategories.includes(category.styleCategoryId)
                                    ? 'brightness-110 ring-2 ring-blue-400'
                                    : 'hover:scale-105'
                                  }
                                `}
                                style={{ width: '128px', height: '128px' }}
                              >
                                <img
                                  src={singleImageUrl}
                                  alt={category.displayName}
                                  className="w-full h-full object-cover"
                                  style={{ width: '128px', height: '128px' }}
                                  onError={handleSingleImageError}
                                  onLoad={handleSingleImageLoad}
                                />
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mb-3">
                    <div className="flex justify-center">
                      <div
                        className="bg-gradient-to-br from-gray-200 to-gray-300 rounded-lg flex items-center justify-center shadow-md"
                        style={{ width: '128px', height: '128px' }}
                      >
                        <span className="text-gray-500 text-sm">이미지 없음</span>
                      </div>
                    </div>
                  </div>
                )}

                <h3 className={`
                  text-lg font-bold mb-1 text-center
                  ${selectedCategories.includes(category.styleCategoryId)
                    ? 'text-blue-700'
                    : 'text-gray-900'
                  }
                `}>
                  {category.displayName}
                </h3>

                {category.description && (
                  <p className={`
                    text-xs text-center mb-2
                    ${selectedCategories.includes(category.styleCategoryId)
                      ? 'text-blue-600 font-medium'
                      : 'text-gray-600'
                    }
                  `}>
                    {category.description}
                  </p>
                )}

                {selectedCategories.includes(category.styleCategoryId) && (
                  <div className="mt-2 text-center">
                    <span className="inline-block px-2 py-1 bg-blue-500 text-white text-xs font-bold rounded-full">
                      선택됨
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="text-center px-4">
          <div className="mb-4">
            <p className="text-sm text-gray-600">
              선택된 스타일: <span className="font-semibold text-blue-600">{selectedCategories.length}개</span>
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || selectedCategories.length === 0}
              className={`
                w-full py-3 rounded-lg font-medium transition-colors
                ${selectedCategories.length === 0 || submitting
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
                }
              `}
            >
              {submitting ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  저장 중...
                </div>
              ) : (
                isEditMode ? '변경사항 저장' : '선택 완료'
              )}
            </button>

            {onSkip && (
              <button
                type="button"
                onClick={onSkip}
                className="w-full py-3 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors text-sm"
              >
                나중에 설정하기
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StyleCategorySelector;