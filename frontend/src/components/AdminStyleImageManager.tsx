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
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">스타일 이미지 관리</h2>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* 카테고리 선택 */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            카테고리 선택
          </label>
          <select
            value={selectedCategory || ''}
            onChange={(e) => setSelectedCategory(Number(e.target.value))}
            className="w-full md:w-64 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          <div className="mb-8 p-4 bg-gray-50 rounded-lg">
            <h3 className="text-lg font-medium text-gray-900 mb-4">새 이미지 업로드</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  이미지 파일 *
                </label>
                <input
                  id="file-upload"
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 file:mr-4 file:py-1 file:px-2 file:rounded file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                />
                <p className="mt-1 text-xs text-gray-500">
                  JPEG, PNG, WebP 형식, 최대 10MB
                </p>
                {selectedFile && (
                  <p className="mt-1 text-sm text-green-600">
                    선택된 파일: {selectedFile.name} ({Math.round(selectedFile.size / 1024)}KB)
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  이미지 이름
                </label>
                <input
                  type="text"
                  value={newImageName || ''}
                  onChange={(e) => setNewImageName(e.target.value)}
                  placeholder="이미지 이름"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  설명
                </label>
                <textarea
                  value={newImageDescription || ''}
                  onChange={(e) => setNewImageDescription(e.target.value)}
                  placeholder="이미지 설명"
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  표시 순서
                </label>
                <input
                  type="number"
                  value={newImageDisplayOrder}
                  onChange={(e) => setNewImageDisplayOrder(Number(e.target.value))}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="mt-4">
              <button
                onClick={handleAddImage}
                disabled={isAddingImage || !selectedFile}
                className={`px-4 py-2 rounded-md font-medium ${
                  isAddingImage || !selectedFile
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {isAddingImage ? '업로드 중...' : '파일 업로드'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 이미지 목록 */}
      {selectedCategory && (
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            현재 이미지 목록 ({images.length}개)
          </h3>

          {images.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              등록된 이미지가 없습니다.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {images.map((image) => (
                <div key={image.styleImageId} className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="aspect-square bg-gray-100 flex items-center justify-center relative">
                    <img
                      src={image.imageUrl}
                      alt={image.imageName || `이미지 ${image.styleImageId}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        const parent = target.parentElement;
                        if (parent && !parent.querySelector('.error-placeholder')) {
                          const errorDiv = document.createElement('div');
                          errorDiv.className = 'error-placeholder absolute inset-0 flex flex-col items-center justify-center text-center p-4 bg-gray-50';
                          errorDiv.innerHTML = `
                            <div class="text-gray-400 mb-2">
                              <svg class="w-12 h-12 mx-auto" fill="currentColor" viewBox="0 0 20 20">
                                <path fill-rule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clip-rule="evenodd" />
                              </svg>
                            </div>
                            <p class="text-xs text-gray-500 mb-1">이미지 로딩 실패</p>
                            <p class="text-xs text-gray-400 break-all max-w-full">${image.imageUrl}</p>
                            <div class="mt-2 text-xs text-red-500">
                              ${image.imageUrl.startsWith('/assets/') ? '이미지 파일이 존재하지 않습니다' : 'S3 이미지에 접근할 수 없습니다'}
                            </div>
                          `;
                          parent.appendChild(errorDiv);
                        }
                      }}
                      onLoad={() => {
                        console.log('이미지 로딩 성공:', image.imageUrl);
                      }}
                    />
                  </div>
                  <div className="p-3">
                    <div className="mb-2">
                      <h4 className="font-medium text-gray-900 text-sm">
                        {image.imageName || `이미지 ${image.styleImageId}`}
                      </h4>
                      {image.description && (
                        <p className="text-xs text-gray-600 mt-1">{image.description}</p>
                      )}
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                      <span>순서: {image.displayOrder}</span>
                      <span className={`px-2 py-1 rounded-full ${
                        image.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {image.isActive ? '활성' : '비활성'}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteImage(image.styleImageId)}
                      className="w-full px-3 py-1 text-xs text-red-600 border border-red-200 rounded hover:bg-red-50"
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