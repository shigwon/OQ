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
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h1 style={{
              fontSize: '20px',
              fontWeight: 'bold',
              color: '#111827',
              margin: 0
            }}>관리자 페이지</h1>
            <span style={{
              fontSize: '12px',
              color: '#6b7280',
              backgroundColor: '#f3f4f6',
              padding: '4px 8px',
              borderRadius: '4px',
              fontWeight: '500'
            }}>
              {user.nickName}
            </span>
          </div>
          <button
            onClick={() => navigate('/')}
            style={{
              padding: '10px 20px',
              backgroundColor: '#1f2937',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            뒤로가기
          </button>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main style={{
        maxWidth: '1000px',
        margin: '0 auto',
        padding: '32px 24px'
      }}>
        <div style={{
          backgroundColor: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '16px',
          overflow: 'hidden'
        }}>
          {/* 탭 메뉴 */}
          <div style={{
            borderBottom: '1px solid #e5e7eb',
            backgroundColor: '#f9fafb',
            padding: '0 32px'
          }}>
            <div style={{
              display: 'flex',
              gap: '32px'
            }}>
              <button
                onClick={() => setActiveTab('images')}
                style={{
                  padding: '16px 0',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: activeTab === 'images' ? '#2563eb' : '#6b7280',
                  borderBottom: activeTab === 'images' ? '2px solid #2563eb' : '2px solid transparent',
                  backgroundColor: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                스타일 이미지 관리
              </button>
              <button
                onClick={() => setActiveTab('categories')}
                style={{
                  padding: '16px 0',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: activeTab === 'categories' ? '#2563eb' : '#6b7280',
                  borderBottom: activeTab === 'categories' ? '2px solid #2563eb' : '2px solid transparent',
                  backgroundColor: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                카테고리 관리
              </button>
            </div>
          </div>

          {/* 탭 콘텐츠 */}
          <div>
            {activeTab === 'images' && <AdminStyleImageManager />}
            {activeTab === 'categories' && <AdminCategoryManager />}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminPage;