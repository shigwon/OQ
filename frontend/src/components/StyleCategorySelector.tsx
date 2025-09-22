import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  const navigate = useNavigate();

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const accessToken = localStorage.getItem("accessToken");

  useEffect(() => {
    fetchStyleCategories();
  }, []);

  // S3 이미지의 presigned URL을 가져오는 함수
  const getPresignedUrl = async (imageKey: string): Promise<string | null> => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/styles/images/presigned-url`, {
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
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/styles/categories`, {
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
      navigate('/login');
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
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#ffffff',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid #e5e7eb',
            borderTop: '4px solid #2563eb',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }}></div>
          <p style={{
            color: '#6b7280',
            fontSize: '16px'
          }}>스타일 카테고리를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#ffffff',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* 헤더 */}
      <header style={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e5e7eb',
        padding: '16px 24px',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <h1 style={{
            fontSize: '20px',
            fontWeight: 'bold',
            color: '#111827',
            margin: 0
          }}>
            {isEditMode ? '스타일 선호도 변경' : '선호하는 스타일을 선택해주세요'}
          </h1>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main style={{
        maxWidth: '600px',
        margin: '0 auto',
        padding: '32px 24px'
      }}>
        <div style={{
          textAlign: 'center',
          marginBottom: '32px'
        }}>
          <p style={{
            fontSize: '16px',
            color: '#6b7280',
            margin: 0
          }}>
            {isEditMode
              ? '변경하고 싶은 스타일을 선택하고 저장해주세요.'
              : '여러 개의 스타일을 선택할 수 있습니다.'
            }
          </p>
        </div>

        {error && (
          <div style={{
            marginBottom: '24px',
            padding: '16px',
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '12px'
          }}>
            <p style={{
              color: '#dc2626',
              fontSize: '14px',
              margin: 0
            }}>{error}</p>
          </div>
        )}

        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          marginBottom: '32px'
        }}>
          {styleCategories.map((category) => (
            <div
              key={category.styleCategoryId}
              style={{
                position: 'relative',
                cursor: 'pointer',
                borderRadius: '12px',
                border: selectedCategories.includes(category.styleCategoryId)
                  ? '2px solid #2563eb'
                  : '2px solid #d1d5db',
                backgroundColor: selectedCategories.includes(category.styleCategoryId)
                  ? '#eff6ff'
                  : '#ffffff',
                boxShadow: selectedCategories.includes(category.styleCategoryId)
                  ? '0 10px 25px rgba(37, 99, 235, 0.15)'
                  : '0 1px 3px rgba(0, 0, 0, 0.1)',
                transition: 'all 0.2s'
              }}
              onClick={() => handleCategoryToggle(category.styleCategoryId)}
              onMouseOver={(e) => {
                if (!selectedCategories.includes(category.styleCategoryId)) {
                  e.currentTarget.style.borderColor = '#9ca3af';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.1)';
                }
              }}
              onMouseOut={(e) => {
                if (!selectedCategories.includes(category.styleCategoryId)) {
                  e.currentTarget.style.borderColor = '#d1d5db';
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.1)';
                }
              }}
            >
              <div style={{ padding: '20px' }}>
                {selectedCategories.includes(category.styleCategoryId) && (
                  <div style={{
                    position: 'absolute',
                    top: '-8px',
                    right: '-8px',
                    zIndex: 10
                  }}>
                    <div style={{
                      width: '32px',
                      height: '32px',
                      backgroundColor: '#2563eb',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: '0 10px 25px rgba(0, 0, 0, 0.25)',
                      animation: 'bounce 1s infinite'
                    }}>
                      <svg style={{
                        width: '20px',
                        height: '20px',
                        color: 'white'
                      }} fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  </div>
                )}

                {category.styleImages && category.styleImages.length > 0 ? (
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ position: 'relative' }}>
                      <div
                        className="horizontal-scroll"
                        style={{
                          display: 'flex',
                          gap: '12px',
                          overflowX: 'auto',
                          scrollbarWidth: 'none',
                          msOverflowStyle: 'none',
                          paddingBottom: '8px'
                        }}
                      >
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
                            <div key={image.styleImageId} style={{
                              flexShrink: 0,
                              minWidth: '100px'
                            }}>
                              <div
                                style={{
                                  width: '100px',
                                  height: '100px',
                                  borderRadius: '8px',
                                  overflow: 'hidden',
                                  boxShadow: selectedCategories.includes(category.styleCategoryId)
                                    ? '0 4px 12px rgba(37, 99, 235, 0.3), 0 0 0 2px #3b82f6'
                                    : '0 2px 8px rgba(0, 0, 0, 0.1)',
                                  transition: 'all 0.3s',
                                  filter: selectedCategories.includes(category.styleCategoryId)
                                    ? 'brightness(1.1)'
                                    : 'brightness(1)',
                                  transform: 'scale(1)'
                                }}
                                onMouseOver={(e) => {
                                  if (!selectedCategories.includes(category.styleCategoryId)) {
                                    e.currentTarget.style.transform = 'scale(1.05)';
                                  }
                                }}
                                onMouseOut={(e) => {
                                  e.currentTarget.style.transform = 'scale(1)';
                                }}
                              >
                                <img
                                  src={decodedUrl}
                                  alt={`${category.displayName} ${index + 1}`}
                                  style={{
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover'
                                  }}
                                  onError={handleImageError}
                                  onLoad={handleImageLoad}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* 스와이프 힌트 */}
                      {category.styleImages.length > 1 && (
                        <div style={{
                          textAlign: 'center',
                          marginTop: '8px',
                          fontSize: '10px',
                          color: '#9ca3af',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '4px'
                        }}>
                          <span>{category.styleImages.length}개 스타일</span>
                          <span style={{ fontSize: '12px' }}>←→</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'center'
                    }}>
                      <div
                        style={{
                          width: '100px',
                          height: '100px',
                          background: 'linear-gradient(135deg, #e5e7eb, #d1d5db)',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
                        }}
                      >
                        <span style={{
                          color: '#6b7280',
                          fontSize: '12px'
                        }}>이미지 없음</span>
                      </div>
                    </div>
                  </div>
                )}

                <h3 style={{
                  fontSize: '18px',
                  fontWeight: 'bold',
                  marginBottom: '8px',
                  textAlign: 'center',
                  color: selectedCategories.includes(category.styleCategoryId)
                    ? '#1d4ed8'
                    : '#1f2937'
                }}>
                  {category.displayName}
                </h3>

                {category.description && (
                  <p style={{
                    fontSize: '12px',
                    textAlign: 'center',
                    marginBottom: '12px',
                    color: selectedCategories.includes(category.styleCategoryId)
                      ? '#2563eb'
                      : '#6b7280',
                    fontWeight: selectedCategories.includes(category.styleCategoryId)
                      ? '500'
                      : '400'
                  }}>
                    {category.description}
                  </p>
                )}

                {selectedCategories.includes(category.styleCategoryId) && (
                  <div style={{
                    marginTop: '12px',
                    textAlign: 'center'
                  }}>
                    <span style={{
                      display: 'inline-block',
                      padding: '4px 12px',
                      backgroundColor: '#2563eb',
                      color: 'white',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      borderRadius: '20px'
                    }}>
                      선택됨
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div style={{
          textAlign: 'center',
          padding: '0 16px'
        }}>
          <div style={{ marginBottom: '24px' }}>
            <p style={{
              fontSize: '14px',
              color: '#6b7280'
            }}>
              선택된 스타일: <span style={{
                fontWeight: '600',
                color: '#2563eb'
              }}>{selectedCategories.length}개</span>
            </p>
          </div>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px'
          }}>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || selectedCategories.length === 0}
              style={{
                width: '100%',
                padding: '16px',
                borderRadius: '8px',
                fontWeight: '600',
                fontSize: '16px',
                border: 'none',
                cursor: selectedCategories.length === 0 || submitting ? 'not-allowed' : 'pointer',
                backgroundColor: selectedCategories.length === 0 || submitting ? '#d1d5db' : '#2563eb',
                color: selectedCategories.length === 0 || submitting ? '#9ca3af' : 'white',
                transition: 'background-color 0.2s'
              }}
              onMouseOver={(e) => {
                if (selectedCategories.length > 0 && !submitting) {
                  (e.target as HTMLElement).style.backgroundColor = '#1d4ed8';
                }
              }}
              onMouseOut={(e) => {
                if (selectedCategories.length > 0 && !submitting) {
                  (e.target as HTMLElement).style.backgroundColor = '#2563eb';
                }
              }}
            >
              {submitting ? (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <div style={{
                    width: '16px',
                    height: '16px',
                    border: '2px solid white',
                    borderTop: '2px solid transparent',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite',
                    marginRight: '8px'
                  }}></div>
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
                style={{
                  width: '100%',
                  padding: '16px',
                  color: '#6b7280',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  backgroundColor: 'transparent',
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onMouseOver={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = '#f9fafb';
                }}
                onMouseOut={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = 'transparent';
                }}
              >
                나중에 설정하기
              </button>
            )}
          </div>
        </div>
      </main>

      {/* 애니메이션을 위한 스타일 태그 */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes bounce {
          0%, 100% {
            transform: translateY(-25%);
            animation-timing-function: cubic-bezier(0.8, 0, 1, 1);
          }
          50% {
            transform: translateY(0);
            animation-timing-function: cubic-bezier(0, 0, 0.2, 1);
          }
        }
      `}</style>
    </div>
  );
};

export default StyleCategorySelector;