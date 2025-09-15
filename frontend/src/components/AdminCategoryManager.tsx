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
        <h2 className="text-xl font-semibold text-gray-900 mb-4">스타일 카테고리 관리</h2>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600">{error}</p>
          </div>
        )}

        {/* 카테고리 추가/수정 폼 */}
        <div className="mb-8 p-4 bg-gray-50 rounded-lg">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {editingCategory ? '카테고리 수정' : '새 카테고리 추가'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                카테고리명 (영문) *
              </label>
              <input
                type="text"
                value={formData.categoryName}
                onChange={(e) => setFormData({ ...formData, categoryName: e.target.value })}
                placeholder="casual, formal, sport 등"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                표시명 (한글) *
              </label>
              <input
                type="text"
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                placeholder="캐주얼, 포멀, 스포츠 등"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                설명
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="카테고리에 대한 설명을 입력하세요"
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex items-center">
              <input
                type="checkbox"
                id="isActive"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="isActive" className="ml-2 block text-sm text-gray-700">
                활성 상태
              </label>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={handleSubmit}
              disabled={isAddingCategory || !formData.categoryName.trim() || !formData.displayName.trim()}
              className={`px-4 py-2 rounded-md font-medium ${
                isAddingCategory || !formData.categoryName.trim() || !formData.displayName.trim()
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {isAddingCategory ?
                (editingCategory ? '수정 중...' : '추가 중...') :
                (editingCategory ? '카테고리 수정' : '카테고리 추가')
              }
            </button>
            {editingCategory && (
              <button
                onClick={resetForm}
                className="px-4 py-2 rounded-md font-medium bg-gray-300 text-gray-700 hover:bg-gray-400"
              >
                취소
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 카테고리 목록 */}
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          현재 카테고리 목록 ({categories.length}개)
        </h3>

        {categories.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            등록된 카테고리가 없습니다.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    카테고리명
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    표시명
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    설명
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    이미지 수
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    상태
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    작업
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {categories.map((category) => (
                  <tr key={category.styleCategoryId} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {category.categoryName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {category.displayName}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                      {category.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {category.styleImages?.length || 0}개
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        category.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {category.isActive ? '활성' : '비활성'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(category)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          수정
                        </button>
                        <button
                          onClick={() => handleToggleActive(category.styleCategoryId, category.isActive)}
                          className={`${
                            category.isActive
                              ? 'text-red-600 hover:text-red-900'
                              : 'text-green-600 hover:text-green-900'
                          }`}
                        >
                          {category.isActive ? '비활성화' : '활성화'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 알림 메시지 */}
      <div className="mt-8 p-4 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-green-800">
              기능 안내
            </h3>
            <div className="mt-2 text-sm text-green-700">
              <p>
                카테고리 추가, 수정, 활성화/비활성화 기능이 모두 구현되어 사용 가능합니다.
                관리자 권한이 있는 사용자만 이 기능들을 사용할 수 있습니다.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminCategoryManager;