import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import AdminStyleImageManager from '../components/AdminStyleImageManager';
import AdminCategoryManager from '../components/AdminCategoryManager';

const AdminPage = () => {
  const navigate = useNavigate();
  const { user, isLoggedIn, initializeFromToken } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'images' | 'categories'>('images');
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    const initializeAuth = async () => {
      await initializeFromToken();
      setIsInitializing(false);
    };

    initializeAuth();
  }, [initializeFromToken]);

  useEffect(() => {
    if (!isInitializing) {
      if (!isLoggedIn || !user || user.role !== 'admin') {
        alert('관리자 권한이 필요합니다.');
        navigate('/');
        return;
      }
    }
  }, [isInitializing, isLoggedIn, user, navigate]);

  if (isInitializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">권한을 확인하는 중...</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn || !user || user.role !== 'admin') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto py-8 px-4">
        {/* 헤더 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">관리자 페이지</h1>
          <p className="text-gray-600">스타일 이미지와 카테고리를 관리할 수 있습니다.</p>
          <div className="mt-4 flex items-center gap-4">
            <span className="text-sm text-gray-500">관리자:</span>
            <span className="text-sm font-medium text-blue-600">{user.nickName}</span>
            <button
              onClick={() => navigate('/')}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              메인으로 돌아가기
            </button>
          </div>
        </div>

        {/* 탭 메뉴 */}
        <div className="mb-8">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('images')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'images'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                스타일 이미지 관리
              </button>
              <button
                onClick={() => setActiveTab('categories')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'categories'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                카테고리 관리
              </button>
            </nav>
          </div>
        </div>

        {/* 탭 콘텐츠 */}
        <div className="bg-white rounded-lg shadow">
          {activeTab === 'images' && <AdminStyleImageManager />}
          {activeTab === 'categories' && <AdminCategoryManager />}
        </div>
      </div>
    </div>
  );
};

export default AdminPage;