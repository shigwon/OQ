import React from 'react';

interface ClothingItem {
  category: string;
  item: string;
  color: string;
  material: string;
}

interface ClothingRecommendation {
  title: string;
  description: string;
  items: ClothingItem[];
  styling_tips: string;
  tpo_reason?: string;
}

interface ClothingRecommendationModalProps {
  isOpen: boolean;
  onClose: () => void;
  recommendations: ClothingRecommendation[];
}

const ClothingRecommendationModal: React.FC<ClothingRecommendationModalProps> = ({
  isOpen,
  onClose,
  recommendations
}) => {
  if (!isOpen) return null;

  const getItemImage = (category: string, item: string) => {
    return `https://via.placeholder.com/120x150/f3f4f6/1f2937?text=${encodeURIComponent(item)}`;
  };

  const getCategoryIcon = (category: string) => {
    const iconMap: { [key: string]: string } = {
      '상의': '👔',
      '하의': '👖',
      // '아우터': '🧥',
      // '신발': '👟',
      // '악세서리': '⌚',
      // '원피스': '👗',
      '스커트': '👗'
    };
    return iconMap[category] || '👕';
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      zIndex: 9999,
      display: 'flex'
    }}>
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)'
        }}
        onClick={onClose}
      />

      <div
        style={{
          position: 'relative',
          marginLeft: 'auto',
          height: '100%',
          width: '500px',
          backgroundColor: 'white',
          boxShadow: '-4px 0 20px rgba(0, 0, 0, 0.15)',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.3s ease-out',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px',
          borderBottom: '1px solid #e5e7eb',
          backgroundColor: 'white'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              backgroundColor: '#ff6b35',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <span style={{ color: 'white', fontSize: '14px', fontWeight: 'bold' }}>👗</span>
            </div>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: '600', color: '#1f2937', margin: 0 }}>AI 옷 추천</h2>
              <p style={{ fontSize: '14px', color: '#6b7280', margin: 0 }}>상황에 맞는 완벽한 코디</p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              padding: '8px',
              backgroundColor: 'transparent',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'background-color 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.backgroundColor = '#f3f4f6';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <svg style={{ width: '20px', height: '20px', color: '#6b7280' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px'
        }}>
            {recommendations && recommendations.length > 0 ? (
              recommendations.map((recommendation, index) => (
                <div key={index} style={{
                  backgroundColor: '#f9fafb',
                  borderRadius: '12px',
                  padding: '16px',
                  border: '1px solid #e5e7eb',
                  marginBottom: '24px'
                }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between', // 제목과 버튼 그룹을 양 끝으로
                      marginBottom: '12px',
                      gap: '8px'
                    }}
                  >
                    {/* 왼쪽: 번호 + 제목 */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          backgroundColor: '#ff6b35',
                          color: 'white',
                          fontSize: '12px',
                          fontWeight: 'bold',
                          padding: '4px 8px',
                          borderRadius: '20px'
                        }}
                      >
                        {index + 1}
                      </span>
                      <h3
                        style={{
                          fontWeight: '600',
                          color: '#1f2937',
                          fontSize: '16px',
                          margin: 0
                        }}
                      >
                      {recommendation.title}
                      </h3>
                    </div>

                    {/* 오른쪽: 버튼 그룹 */}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        style={{
                          padding: '4px 8px',
                          backgroundColor: '#3b82f6',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '12px'
                        }}
                      >
                        미리보기
                      </button>
                      <button
                        style={{
                          padding: '4px 8px',
                          backgroundColor: '#10b981',
                          color: 'white',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontSize: '12px'
                        }}
                      >
                        장바구니
                      </button>
                    </div>
                  </div>

                  <p style={{
                    fontSize: '14px',
                    color: '#6b7280',
                    marginBottom: '16px',
                    lineHeight: '1.5',
                    margin: '0 0 16px 0'
                  }}>
                    {recommendation.description}
                  </p>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '12px',
                    marginBottom: '16px'
                  }}>
                    {recommendation.items.map((item, itemIndex) => (
                      <div key={itemIndex} style={{
                        backgroundColor: 'white',
                        borderRadius: '8px',
                        padding: '12px',
                        border: '1px solid #f3f4f6',
                        transition: 'border-color 0.2s'
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.borderColor = '#fed7c3';
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.borderColor = '#f3f4f6';
                      }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          marginBottom: '8px'
                        }}>
                          <span style={{ fontSize: '18px' }}>{getCategoryIcon(item.category)}</span>
                          <span style={{
                            fontSize: '12px',
                            fontWeight: '500',
                            color: '#6b7280',
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em'
                          }}>
                            {item.category}
                          </span>
                        </div>

                        <div style={{
                          aspectRatio: '1',
                          backgroundColor: '#f3f4f6',
                          borderRadius: '8px',
                          marginBottom: '8px',
                          overflow: 'hidden'
                        }}>
                          <img
                            src={getItemImage(item.category, item.item)}
                            alt={item.item}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover'
                            }}
                          />
                        </div>

                        <div>
                          <h4 style={{
                            fontWeight: '500',
                            fontSize: '14px',
                            color: '#1f2937',
                            marginBottom: '4px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical'
                          }}>
                            {item.item}
                          </h4>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            marginBottom: '4px'
                          }}>
                            <div
                              style={{
                                width: '12px',
                                height: '12px',
                                borderRadius: '50%',
                                border: '1px solid #d1d5db',
                                backgroundColor: item.color.toLowerCase() === 'white' || item.color.toLowerCase() === '화이트' ? '#ffffff' :
                                               item.color.toLowerCase() === 'black' || item.color.toLowerCase() === '블랙' ? '#000000' :
                                               item.color.toLowerCase() === 'navy' || item.color.toLowerCase() === '네이비' ? '#001f3f' :
                                               item.color.toLowerCase() === 'gray' || item.color.toLowerCase() === '그레이' ? '#6b7280' :
                                               item.color.toLowerCase() === 'brown' || item.color.toLowerCase() === '브라운' ? '#8b4513' : '#6b7280'
                              }}
                            />
                            <span style={{ fontSize: '12px', color: '#6b7280' }}>{item.color}</span>
                          </div>
                          <p style={{ fontSize: '12px', color: '#9ca3af', margin: 0 }}>{item.material}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ fontSize: '14px' }}>
                    <div style={{
                      backgroundColor: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      borderRadius: '8px',
                      padding: '12px',
                      marginBottom: '12px'
                    }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        marginBottom: '4px'
                      }}>
                        <span style={{ color: '#2563eb' }}>💡</span>
                        <span style={{ fontWeight: '500', color: '#1e3a8a' }}>스타일링 팁</span>
                      </div>
                      <p style={{
                        color: '#1e40af',
                        lineHeight: '1.5',
                        margin: 0
                      }}>{recommendation.styling_tips}</p>
                    </div>

                    {recommendation.tpo_reason && (
                      <div style={{
                        backgroundColor: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        borderRadius: '8px',
                        padding: '12px'
                      }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          marginBottom: '4px'
                        }}>
                          <span style={{ color: '#16a34a' }}>🎯</span>
                          <span style={{ fontWeight: '500', color: '#14532d' }}>TPO 적합성</span>
                        </div>
                        <p style={{
                          color: '#15803d',
                          lineHeight: '1.5',
                          margin: 0
                        }}>{recommendation.tpo_reason}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div style={{
                textAlign: 'center',
                padding: '48px 0'
              }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  backgroundColor: '#e5e7eb',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 16px auto'
                }}>
                  <span style={{ fontSize: '32px' }}>👗</span>
                </div>
                <h3 style={{
                  fontSize: '18px',
                  fontWeight: '500',
                  color: '#1f2937',
                  margin: '0 0 8px 0'
                }}>추천 정보 없음</h3>
                <p style={{
                  color: '#6b7280',
                  margin: 0
                }}>AI가 추천을 생성하지 못했습니다.</p>
              </div>
            )}
        </div>

        <div style={{
          borderTop: '1px solid #e5e7eb',
          padding: '16px',
          backgroundColor: 'white'
        }}>
          <button
            onClick={onClose}
            style={{
              width: '100%',
              backgroundColor: '#ff6b35',
              color: 'white',
              fontWeight: '500',
              padding: '12px 16px',
              borderRadius: '8px',
              border: 'none',
              cursor: 'pointer',
              transition: 'background-color 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.backgroundColor = '#e55a2b';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.backgroundColor = '#ff6b35';
            }}
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClothingRecommendationModal;