import { useState, useEffect } from 'react';
import type { StyleCategory, StyleImage } from '../types/api';

const AdminStyleImageManager = () => {
  const [categories, setCategories] = useState<StyleCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [images, setImages] = useState<StyleImage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAddingImage, setIsAddingImage] = useState(false);

  // 이미지 추가 폼 상태
  const [newImageName, setNewImageName] = useState('');
  const [newImageDescription, setNewImageDescription] = useState('');
  const [newImageDisplayOrder, setNewImageDisplayOrder] = useState<number>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const accessToken = localStorage.getItem("accessToken");

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (selectedCategory) {
      fetchImages(selectedCategory);
    }
  }, [selectedCategory]);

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

      if (data.length > 0 && !selectedCategory) {
        setSelectedCategory(data[0].styleCategoryId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다');
    } finally {
      setLoading(false);
    }
  };

  const fetchImages = async (categoryId: number) => {
    try {
      const response = await fetch(`${BASE_URL}/api/styles/categories/${categoryId}/images`, {
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
        },
      });

      if (!response.ok) {
        throw new Error('이미지 불러오기 실패');
      }

      const data: StyleImage[] = await response.json();
      setImages(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '이미지 불러오기 실패');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // 파일 크기 체크 (10MB)
      if (file.size > 10 * 1024 * 1024) {
        setError('파일 크기는 10MB 이하여야 합니다');
        return;
      }

      // 파일 형식 체크
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        setError('JPEG, PNG, WebP 형식의 이미지만 업로드 가능합니다');
        return;
      }

      setSelectedFile(file);
      setError(null);

      // 파일명을 이미지 이름으로 자동 설정
      if (!newImageName) {
        const nameWithoutExtension = file.name.substring(0, file.name.lastIndexOf('.'));
        setNewImageName(nameWithoutExtension);
      }
    }
  };

  const handleAddImage = async () => {
    if (!selectedCategory) {
      setError('카테고리를 선택해주세요');
      return;
    }

    if (!selectedFile) {
      setError('업로드할 파일을 선택해주세요');
      return;
    }

    try {
      setIsAddingImage(true);
      setError(null);

      // 파일 업로드
      const formData = new FormData();
      formData.append('file', selectedFile);
      if (newImageName) formData.append('imageName', newImageName);
      if (newImageDescription) formData.append('description', newImageDescription);
      if (newImageDisplayOrder) formData.append('displayOrder', newImageDisplayOrder.toString());

      const response = await fetch(
        `${BASE_URL}/api/styles/categories/${selectedCategory}/images/upload`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error('이미지 업로드 실패');
      }

      // 폼 초기화
      setNewImageName('');
      setNewImageDescription('');
      setNewImageDisplayOrder(1);
      setSelectedFile(null);

      // 파일 입력 초기화
      const fileInput = document.getElementById('file-upload') as HTMLInputElement;
      if (fileInput) fileInput.value = '';

      // 이미지 목록 새로고침
      fetchImages(selectedCategory);

      alert('이미지가 성공적으로 업로드되었습니다');
    } catch (err) {
      setError(err instanceof Error ? err.message : '이미지 업로드 실패');
    } finally {
      setIsAddingImage(false);
    }
  };

  const handleDeleteImage = async (imageId: number) => {
    if (!confirm('정말로 이 이미지를 삭제하시겠습니까?')) {
      return;
    }

    try {
      const response = await fetch(`${BASE_URL}/api/styles/images/${imageId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('이미지 삭제 실패');
      }

      // 이미지 목록 새로고침
      if (selectedCategory) {
        fetchImages(selectedCategory);
      }

      alert('이미지가 성공적으로 삭제되었습니다');
    } catch (err) {
      setError(err instanceof Error ? err.message : '이미지 삭제 실패');
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '32px', textAlign: 'center' }}>
        <div style={{ color: '#6b7280' }}>이미지를 불러오는 중...</div>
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

      {/* 카테고리 선택 */}
      <div style={{ marginBottom: '32px' }}>
        <label style={{
          display: 'block',
          fontSize: '14px',
          fontWeight: '500',
          color: '#374151',
          marginBottom: '8px'
        }}>
          카테고리 선택
        </label>
        <select
          value={selectedCategory || ''}
          onChange={(e) => setSelectedCategory(Number(e.target.value))}
          style={{
            width: '100%',
            maxWidth: '300px',
            padding: '12px',
            border: '1px solid #d1d5db',
            borderRadius: '8px',
            fontSize: '14px',
            outline: 'none',
            backgroundColor: 'white'
          }}
        >
          <option value="">카테고리를 선택하세요</option>
          {categories.map((category) => (
            <option key={category.styleCategoryId} value={category.styleCategoryId}>
              {category.displayName}
            </option>
          ))}
        </select>
      </div>

      {/* 이미지 추가 폼 */}
      {selectedCategory && (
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
            새 이미지 업로드
          </h3>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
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
                이미지 파일 *
              </label>
              <input
                id="file-upload"
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={handleFileChange}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  outline: 'none',
                  backgroundColor: 'white'
                }}
              />
              <p style={{
                marginTop: '6px',
                fontSize: '12px',
                color: '#6b7280',
                margin: '6px 0 0 0'
              }}>
                JPEG, PNG, WebP 형식, 최대 10MB
              </p>
              {selectedFile && (
                <p style={{
                  marginTop: '6px',
                  fontSize: '14px',
                  color: '#059669',
                  margin: '6px 0 0 0'
                }}>
                  선택된 파일: {selectedFile.name} ({Math.round(selectedFile.size / 1024)}KB)
                </p>
              )}
            </div>

            <div>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: '#374151',
                marginBottom: '6px'
              }}>
                이미지 이름
              </label>
              <input
                type="text"
                value={newImageName || ''}
                onChange={(e) => setNewImageName(e.target.value)}
                placeholder="이미지 이름을 입력하세요"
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
                설명
              </label>
              <textarea
                value={newImageDescription || ''}
                onChange={(e) => setNewImageDescription(e.target.value)}
                placeholder="이미지에 대한 자세한 설명을 입력하세요"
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

            <div>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: '500',
                color: '#374151',
                marginBottom: '6px'
              }}>
                표시 순서
              </label>
              <input
                type="number"
                value={newImageDisplayOrder}
                onChange={(e) => setNewImageDisplayOrder(Number(e.target.value))}
                min="1"
                style={{
                  width: '100%',
                  maxWidth: '150px',
                  padding: '12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
            </div>

            <button
              onClick={handleAddImage}
              disabled={isAddingImage || !selectedFile}
              style={{
                padding: '16px 32px',
                backgroundColor: isAddingImage || !selectedFile ? '#d1d5db' : '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: isAddingImage || !selectedFile ? 'not-allowed' : 'pointer',
                width: 'fit-content'
              }}
            >
              {isAddingImage ? '업로드 중...' : '파일 업로드'}
            </button>
          </div>
        </div>
      )}

      {/* 이미지 목록 */}
      {selectedCategory && (
        <div>
          <h3 style={{
            fontSize: '16px',
            fontWeight: '600',
            color: '#1f2937',
            marginBottom: '20px',
            margin: '0 0 20px 0'
          }}>
            현재 이미지 목록 ({images.length}개)
          </h3>

          {images.length === 0 ? (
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
                등록된 이미지가 없습니다
              </p>
              <p style={{
                color: '#9ca3af',
                fontSize: '14px',
                marginTop: '4px',
                margin: '4px 0 0 0'
              }}>
                새 이미지를 업로드해보세요
              </p>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
              gap: '20px'
            }}>
              {images.map((image) => (
                <div key={image.styleImageId} style={{
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
                }}>
                  <div style={{
                    aspectRatio: '1',
                    backgroundColor: '#f3f4f6',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    overflow: 'hidden'
                  }}>
                    <img
                      src={image.imageUrl}
                      alt={image.imageName || `이미지 ${image.styleImageId}`}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover'
                      }}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const parent = target.parentElement;
                        if (parent && !parent.querySelector('.error-placeholder')) {
                          const errorDiv = document.createElement('div');
                          errorDiv.className = 'error-placeholder';
                          errorDiv.style.cssText = 'position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 16px; background-color: #f9fafb; color: #6b7280; font-size: 12px;';
                          errorDiv.innerHTML = `
                            <div style="margin-bottom: 8px;">이미지 로딩 실패</div>
                            <div style="font-size: 10px; word-break: break-all;">${image.imageUrl}</div>
                          `;
                          parent.appendChild(errorDiv);
                        }
                      }}
                    />
                  </div>
                  <div style={{ padding: '16px' }}>
                    <div style={{ marginBottom: '12px' }}>
                      <h4 style={{
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#1f2937',
                        marginBottom: '4px',
                        margin: '0 0 4px 0'
                      }}>
                        {image.imageName || `이미지 ${image.styleImageId}`}
                      </h4>
                      {image.description && (
                        <p style={{
                          fontSize: '12px',
                          color: '#6b7280',
                          lineHeight: '1.4',
                          margin: 0
                        }}>
                          {image.description}
                        </p>
                      )}
                    </div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: '12px',
                      marginBottom: '12px'
                    }}>
                      <span style={{ color: '#6b7280' }}>
                        순서: {image.displayOrder}
                      </span>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: '500',
                        backgroundColor: image.isActive ? '#dcfce7' : '#fef2f2',
                        color: image.isActive ? '#166534' : '#dc2626',
                        border: `1px solid ${image.isActive ? '#bbf7d0' : '#fecaca'}`
                      }}>
                        {image.isActive ? '활성' : '비활성'}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteImage(image.styleImageId)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        fontSize: '12px',
                        fontWeight: '500',
                        color: '#dc2626',
                        backgroundColor: 'transparent',
                        border: '1px solid #fecaca',
                        borderRadius: '6px',
                        cursor: 'pointer'
                      }}
                    >
                      삭제
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminStyleImageManager;