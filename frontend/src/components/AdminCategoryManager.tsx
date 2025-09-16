import { useState, useEffect } from 'react';
import type { StyleCategory } from '../types/api';

const AdminCategoryManager = () => {
  const [categories, setCategories] = useState<StyleCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [editingCategory, setEditingCategory] = useState<StyleCategory | null>(null);

  // 카테고리 추가/수정 폼 상태
  const [formData, setFormData] = useState({
    categoryName: '',
    displayName: '',
    description: '',
    isActive: true,
  });

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const accessToken = localStorage.getItem("accessToken");

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${BASE_URL}/api/styles/categories`, {
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        },
      });

      if (!response.ok) {
        throw new Error('카테고리 불러오기 실패');
      }

      const data: StyleCategory[] = await response.json();
      setCategories(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      categoryName: '',
      displayName: '',
      description: '',
      isActive: true,
    });
    setEditingCategory(null);
  };

  const handleEdit = (category: StyleCategory) => {
    setFormData({
      categoryName: category.categoryName,
      displayName: category.displayName,
      description: category.description,
      isActive: category.isActive,
    });
    setEditingCategory(category);
  };

  const handleSubmit = async () => {
    if (!formData.categoryName.trim() || !formData.displayName.trim()) {
      setError('카테고리명과 표시명을 입력해주세요');
      return;
    }

    try {
      setIsAddingCategory(true);
      setError(null);

      if (editingCategory) {
        // 카테고리 수정
        const params = new URLSearchParams();
        if (formData.categoryName !== editingCategory.categoryName) {
          params.append('categoryName', formData.categoryName);
        }
        if (formData.displayName !== editingCategory.displayName) {
          params.append('displayName', formData.displayName);
        }
        if (formData.description !== editingCategory.description) {
          params.append('description', formData.description);
        }
        if (formData.isActive !== editingCategory.isActive) {
          params.append('isActive', formData.isActive.toString());
        }

        const response = await fetch(
          `${BASE_URL}/api/styles/categories/${editingCategory.styleCategoryId}?${params}`,
          {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error('카테고리 수정 실패');
        }

        alert('카테고리가 성공적으로 수정되었습니다');
      } else {
        // 카테고리 추가
        const params = new URLSearchParams({
          categoryName: formData.categoryName,
          displayName: formData.displayName,
          ...(formData.description && { description: formData.description }),
        });

        const response = await fetch(`${BASE_URL}/api/styles/categories?${params}`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (!response.ok) {
          throw new Error('카테고리 추가 실패');
        }

        alert('카테고리가 성공적으로 추가되었습니다');
      }

      // 카테고리 목록 새로고침
      await fetchCategories();
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : '카테고리 처리 실패');
    } finally {
      setIsAddingCategory(false);
    }
  };

  const handleToggleActive = async (categoryId: number, currentStatus: boolean) => {
    try {
      const newStatus = !currentStatus;
      const params = new URLSearchParams({
        isActive: newStatus.toString(),
      });

      const response = await fetch(
        `${BASE_URL}/api/styles/categories/${categoryId}?${params}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error('카테고리 상태 변경 실패');
      }

      // 카테고리 목록 새로고침
      await fetchCategories();

      alert(`카테고리가 성공적으로 ${newStatus ? '활성화' : '비활성화'}되었습니다`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '카테고리 상태 변경 실패');
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '32px', textAlign: 'center' }}>
        <div style={{ color: '#6b7280' }}>카테고리를 불러오는 중...</div>
      </div>
    );
  }

  return (
    <div style={{ padding: '32px' }}>
      {error && (
        <div style={{
          marginBottom: '24px',
          padding: '16px',
          backgroundColor: '#fef2f2',
          border: '1px solid #fecaca',
          borderRadius: '8px',
          color: '#dc2626'
        }}>
          {error}
        </div>
      )}

      {/* 카테고리 추가/수정 폼 */}
      <div style={{
        marginBottom: '32px',
        backgroundColor: '#f9fafb',
        border: '1px solid #e5e7eb',
        borderRadius: '12px',
        padding: '24px'
      }}>
        <h3 style={{
          fontSize: '16px',
          fontWeight: '600',
          color: '#1f2937',
          marginBottom: '20px',
          margin: '0 0 20px 0'
        }}>
          {editingCategory ? '카테고리 수정' : '새 카테고리 추가'}
        </h3>

        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '20px'
        }}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '20px'
          }}>
            <div>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: '#374151',
                marginBottom: '6px'
              }}>
                카테고리명 (영문) *
              </label>
              <input
                type="text"
                value={formData.categoryName}
                onChange={(e) => setFormData({ ...formData, categoryName: e.target.value })}
                placeholder="casual, formal, sport 등"
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
            </div>

            <div>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: '#374151',
                marginBottom: '6px'
              }}>
                표시명 (한글) *
              </label>
              <input
                type="text"
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                placeholder="캐주얼, 포멀, 스포츠 등"
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
            </div>
          </div>

          <div>
            <label style={{
              display: 'block',
              fontSize: '14px',
              fontWeight: '500',
              color: '#374151',
              marginBottom: '6px'
            }}>
              설명
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="카테고리에 대한 설명을 입력하세요"
              rows={3}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '14px',
                outline: 'none',
                resize: 'none'
              }}
            />
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              style={{
                width: '16px',
                height: '16px'
              }}
            />
            <label htmlFor="isActive" style={{
              fontSize: '14px',
              color: '#374151',
              cursor: 'pointer'
            }}>
              활성 상태
            </label>
          </div>

          <div style={{
            display: 'flex',
            gap: '12px'
          }}>
            <button
              onClick={handleSubmit}
              disabled={isAddingCategory || !formData.categoryName.trim() || !formData.displayName.trim()}
              style={{
                padding: '16px 32px',
                backgroundColor: isAddingCategory || !formData.categoryName.trim() || !formData.displayName.trim() ? '#d1d5db' : '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: isAddingCategory || !formData.categoryName.trim() || !formData.displayName.trim() ? 'not-allowed' : 'pointer'
              }}
            >
              {isAddingCategory ?
                (editingCategory ? '수정 중...' : '추가 중...') :
                (editingCategory ? '카테고리 수정' : '카테고리 추가')
              }
            </button>
            {editingCategory && (
              <button
                onClick={resetForm}
                style={{
                  padding: '16px 32px',
                  backgroundColor: '#f3f4f6',
                  color: '#374151',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                취소
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 카테고리 목록 */}
      <div>
        <h3 style={{
          fontSize: '16px',
          fontWeight: '600',
          color: '#1f2937',
          marginBottom: '20px',
          margin: '0 0 20px 0'
        }}>
          현재 카테고리 목록 ({categories.length}개)
        </h3>

        {categories.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '48px',
            backgroundColor: '#f9fafb',
            borderRadius: '12px',
            border: '2px dashed #d1d5db'
          }}>
            <p style={{
              color: '#6b7280',
              fontSize: '16px',
              margin: 0
            }}>
              등록된 카테고리가 없습니다
            </p>
            <p style={{
              color: '#9ca3af',
              fontSize: '14px',
              marginTop: '4px',
              margin: '4px 0 0 0'
            }}>
              새 카테고리를 추가해보세요
            </p>
          </div>
        ) : (
          <div style={{
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
          }}>
            {/* 테이블 헤더 */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 2fr 80px 80px 120px',
              gap: '16px',
              padding: '16px 20px',
              backgroundColor: '#f9fafb',
              borderBottom: '1px solid #e5e7eb',
              fontSize: '12px',
              fontWeight: '600',
              color: '#6b7280',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              <div>카테고리명</div>
              <div>표시명</div>
              <div>설명</div>
              <div>이미지 수</div>
              <div>상태</div>
              <div>작업</div>
            </div>

            {/* 테이블 바디 */}
            {categories.map((category, index) => (
              <div
                key={category.styleCategoryId}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 2fr 80px 80px 120px',
                  gap: '16px',
                  padding: '16px 20px',
                  borderBottom: index < categories.length - 1 ? '1px solid #e5e7eb' : 'none',
                  fontSize: '14px',
                  alignItems: 'center'
                }}
              >
                <div style={{
                  fontWeight: '500',
                  color: '#1f2937'
                }}>
                  {category.categoryName}
                </div>
                <div style={{ color: '#1f2937' }}>
                  {category.displayName}
                </div>
                <div style={{
                  color: '#1f2937',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap'
                }}>
                  {category.description || '-'}
                </div>
                <div style={{ color: '#1f2937' }}>
                  {category.styleImages?.length || 0}개
                </div>
                <div>
                  <span style={{
                    padding: '4px 8px',
                    borderRadius: '12px',
                    fontSize: '11px',
                    fontWeight: '600',
                    backgroundColor: category.isActive ? '#dcfce7' : '#fef2f2',
                    color: category.isActive ? '#166534' : '#dc2626'
                  }}>
                    {category.isActive ? '활성' : '비활성'}
                  </span>
                </div>
                <div style={{
                  display: 'flex',
                  gap: '8px'
                }}>
                  <button
                    onClick={() => handleEdit(category)}
                    style={{
                      padding: '4px 8px',
                      fontSize: '12px',
                      fontWeight: '500',
                      color: '#2563eb',
                      backgroundColor: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      textDecoration: 'underline'
                    }}
                  >
                    수정
                  </button>
                  <button
                    onClick={() => handleToggleActive(category.styleCategoryId, category.isActive)}
                    style={{
                      padding: '4px 8px',
                      fontSize: '12px',
                      fontWeight: '500',
                      color: category.isActive ? '#dc2626' : '#059669',
                      backgroundColor: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      textDecoration: 'underline'
                    }}
                  >
                    {category.isActive ? '비활성화' : '활성화'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminCategoryManager;