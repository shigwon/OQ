import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { StyleCategory, StylePreferenceRequest, StylePreferenceResponse } from '../types/api';

const categoryImageImports = import.meta.glob(
  '../assets/cartegory/*/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}',
  { eager: true }
) as Record<string, { default: string } | string>;

const categoryLocalImages = Object.entries(categoryImageImports).reduce<Record<string, string[]>>(
  (acc, [path, module]) => {
    const match = path.match(/\.\.\/assets\/cartegory\/([^/]+)\//);
    if (!match) return acc;
    const folderName = decodeURIComponent(match[1]);
    const imageSrc = typeof module === 'string' ? module : module.default;
    if (!acc[folderName]) {
      acc[folderName] = [];
    }
    acc[folderName].push(imageSrc);
    return acc;
  },
  {}
);

const displayNameToFolderMap: Record<string, string> = {
  '캐주얼': '캐주얼',
};

const useAutoLoop = (speed: number = 40) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const offsetRef = useRef(0);

  const animate = useCallback(() => {
    if (!trackRef.current) return;

    offsetRef.current += speed * 0.016;
    const trackWidth = trackRef.current.scrollWidth / 2;
    if (offsetRef.current >= trackWidth) {
      offsetRef.current = 0;
    }
    trackRef.current.style.transform = `translate3d(-${offsetRef.current}px, 0, 0)`;
    frameRef.current = requestAnimationFrame(animate);
  }, [speed]);

  useEffect(() => {
    frameRef.current = requestAnimationFrame(animate);
    return () => {
      if (frameRef.current) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, [animate]);

  return { trackRef };
};

const AutoLoopImageStrip = ({ images }: { images: string[] }) => {
  const { trackRef } = useAutoLoop();

  if (images.length === 0) return null;

  const doubledImages = [...images, ...images];

  return (
    <div
      style={{
        overflow: 'hidden',
        position: 'relative',
        width: '100%',
        paddingBottom: '8px',
      }}
    >
      <div
        ref={trackRef}
        style={{
          display: 'flex',
          width: 'max-content',
          gap: '12px',
          willChange: 'transform',
        }}
      >
        {doubledImages.map((src, idx) => (
          <div
            key={`${src}-${idx}`}
            style={{
              flexShrink: 0,
              width: '100px',
              height: '100px',
              borderRadius: '8px',
              overflow: 'hidden',
              boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            }}
          >
            <img
              src={src}
              alt={`style-${idx}`}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        ))}
      </div>
    </div>
  );
};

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
  const [isMobile, setIsMobile] = useState(false);
  const navigate = useNavigate();

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const accessToken = localStorage.getItem("accessToken");

  useEffect(() => {
    fetchStyleCategories();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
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

      const categoriesWithoutImages = categories.map((category) => {
        const normalizedDisplayName = category.displayName.trim();
        const folderKey = displayNameToFolderMap[normalizedDisplayName] || normalizedDisplayName;
        const localImages = categoryLocalImages[folderKey] || [];
        const apiImages = Array.isArray(category.styleImages)
          ? category.styleImages.map((img) =>
              typeof img === 'string' ? img : img.imageUrl
            )
          : [];
        const combined = localImages.length > 0 ? localImages : apiImages;
        return {
          ...category,
          styleImages: combined,
        };
      });

      const excludedCategoryIds = [3, 7];
      const filteredCategories = categoriesWithoutImages.filter(
        (category) => !excludedCategoryIds.includes(category.styleCategoryId)
      );

      setStyleCategories(filteredCategories);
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
    <div
      className="min-h-screen p-5"
      style={{ backgroundColor: '#023534' }}
    >
        <div style={{
          maxWidth: isMobile ? '100%' : '600px',
          margin: '0 auto',
          padding: isMobile ? '16px' : '32px 24px',
          minHeight: '100vh',
          backgroundColor: '#023534',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          border: '2px solid #fffbeb ',
          borderRadius: '16px',
          width: isMobile ? '100%' : '83%',
          justifyContent: 'center',
          alignItems: 'center',
      
        }}>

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
            fontSize: '24px',
            color: '#fffbeb',
            margin: 0,
            fontFamily: 'ReperipointOblique',
            fontWeight: '400'
          }}>
            {isEditMode
              ? '변경하고 싶은 스타일을 선택하고 저장해주세요.'
              : '스타일을 선택해주세요! (중복가능)'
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
              color: '#fffbeb',
              fontSize: '14px',
              margin: 0
            }}>{error}</p>
          </div>
        )}

        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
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
                  : '2px solid #fffbeb',
                backgroundColor: selectedCategories.includes(category.styleCategoryId)
                  ? '#eff6ff'
                  : '#023534',
                boxShadow: selectedCategories.includes(category.styleCategoryId)
                  ? '0 10px 25px rgba(37, 99, 235, 0.15)'
                  : '0 1px 3px rgba(0, 0, 0, 0.1)',
                transition: 'all 0.2s'
              }}
              onClick={() => handleCategoryToggle(category.styleCategoryId)}
              onMouseOver={(e) => {
                if (!selectedCategories.includes(category.styleCategoryId)) {
                  e.currentTarget.style.borderColor = '#fffbeb ';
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
                    <AutoLoopImageStrip images={category.styleImages as string[]} />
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
                    : '#fffbeb',
                    fontFamily: 'ReperipointOblique',
                    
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
                      : '#fffbeb',
                      opacity: '0.8',
                    fontWeight: selectedCategories.includes(category.styleCategoryId)
                      ? '500'
                      : '400',
                      fontFamily: 'ReperipointOblique',
                      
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
              fontSize: '20px',
              color: '#fffbeb'
            }}>
              선택된 스타일: <span style={{
                fontWeight: '600',
                color: '#fffbeb',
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
                backgroundColor: '#fffbeb' ,
                color: '#023534' ,
                transition: 'background-color 0.2s'
              }}
              onMouseOver={(e) => {
              
                  (e.target as HTMLElement).style.backgroundColor = '#023534';
                  (e.target as HTMLElement).style.color = '#fffbeb';
                  (e.target as HTMLElement).style.border = '2px solid #fffbeb';
                
              }}
              onMouseOut={(e) => {
               
                  (e.target as HTMLElement).style.backgroundColor = '#fffbeb';
                  (e.target as HTMLElement).style.color = '#023534';
                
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
                  color: '#fffbeb',
                  border: '2px solid #fffbeb',
                  borderRadius: '8px',
                  backgroundColor: 'transparent',
                  fontSize: '14px',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onMouseOver={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = '#fffbeb';
                  (e.target as HTMLElement).style.color = '#023534';
                  
                }}
                onMouseOut={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = 'transparent';
                  (e.target as HTMLElement).style.color = '#fffbeb';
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
    </div>
  );
};

export default StyleCategorySelector;1