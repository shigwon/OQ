import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../stores/authStore';
import OQ_Logo from '../../assets/logos/OQ_Logo_2.png';
import per1 from '../../assets/samples/per1.png';

interface HeaderProps {
  title?: string;
  subtitle?: string;
  onCreatePost?: () => void;
}

const Header: React.FC<HeaderProps> = ({ title = "Fashion", subtitle, onCreatePost }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [profileImage, setProfileImage] = useState<string>('');

  useEffect(() => {
    if (user?.modelImg) {
      setProfileImage(user.modelImg);
    } else {
      setProfileImage(per1);
    }
  }, [user]);

  const handleLogOut = async () => {
    try {
      logout();
      navigate("/login");
    } catch (err) {
      console.error("로그아웃 실패:", err);
    }
  };

  const handleCreatePost = () => {
    if (onCreatePost) {
      onCreatePost();
    } else {
      navigate('/community/create');
    }
  };

  const handleOpenStyleSelector = () => {
    // 스타일 셀렉터 열기 로직
  };

  const handleAdminPage = () => {
    // 관리자 페이지 로직
  };

  return (
    <>
      {/* 네비게이션 바 */}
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
          {/* 왼쪽: 브랜드 */}
          <div style={{ flex: '1 1 0%', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img
              src={profileImage}
              alt="프로필"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                objectFit: 'cover'
              }}
            />
            <div>
              <h1 style={{
                fontSize: '20px',
                fontWeight: 'bold',
                color: '#111827',
                margin: 0
              }}>{title}</h1>
              <p style={{
                fontSize: '14px',
                color: '#6b7280',
                margin: 0
              }}>
                {subtitle || `안녕하세요, ${user?.name || '사용자'}님`}
              </p>
            </div>
          </div>

          {/* 중앙: 로고 이미지 */}
          <div style={{ flex: '1 1 0%', display: 'flex', justifyContent: 'center' }}>
            <img
              src={OQ_Logo}
              alt="로고"
              style={{
                height: '40px',
                objectFit: 'contain'
              }}
            />
          </div>

          {/* 오른쪽: 메뉴 버튼 */}
          <div style={{ flex: '1 1 0%', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              style={{
                padding: '10px 20px',
                backgroundColor: '#1f2937',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'background-color 0.2s'
              }}
              onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#374151'}
              onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#1f2937'}
            >
              메뉴
            </button>
          </div>
        </div>
      </header>

      {/* === 사이드 메뉴 === */}
      {isMenuOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 50
          }}
          onClick={() => setIsMenuOpen(false)}
        >
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: 0,
              height: '100%',
              width: '300px',
              backgroundColor: 'white',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '24px' }}>
              {/* 메뉴 헤더 */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '24px'
              }}>
                <h2 style={{
                  fontSize: '18px',
                  fontWeight: 'bold',
                  margin: 0
                }}>메뉴</h2>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  style={{
                    width: '32px',
                    height: '32px',
                    backgroundColor: '#f3f4f6',
                    border: 'none',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: '#374151'
                  }}
                >
                  ✕
                </button>
              </div>

              {/* 사용자 정보 */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '16px',
                backgroundColor: '#f8fafc',
                borderRadius: '12px',
                marginBottom: '24px'
              }}>
                <img
                  src={profileImage}
                  alt="프로필"
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    objectFit: 'cover'
                  }}
                />
                <div>
                  <h3 style={{
                    fontSize: '16px',
                    fontWeight: '600',
                    margin: 0,
                    marginBottom: '4px'
                  }}>{user?.name || '사용자'}</h3>
                  <p style={{
                    fontSize: '14px',
                    color: '#6b7280',
                    margin: 0
                  }}>{user?.email}</p>
                </div>
              </div>

              {/* 메뉴 항목들 */}
              <div style={{ marginBottom: '24px' }}>
                <button
                  onClick={() => { navigate('/main'); setIsMenuOpen(false); }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    border: 'none',
                    borderRadius: '8px',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '14px',
                    color: '#374151'
                  }}
                  onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                  onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                >
                  🏠 메인 페이지
                </button>

                <button
                  onClick={() => { navigate('/me'); setIsMenuOpen(false); }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    border: 'none',
                    borderRadius: '8px',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '14px',
                    color: '#374151'
                  }}
                  onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                  onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                >
                  👤 내 프로필
                </button>

                <button
                  onClick={() => { handleOpenStyleSelector(); setIsMenuOpen(false); }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    border: 'none',
                    borderRadius: '8px',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '14px',
                    color: '#374151'
                  }}
                  onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                  onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                >
                  🎨 스타일 설정
                </button>

                <button
                  onClick={() => { navigate('/chat'); setIsMenuOpen(false); }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    border: 'none',
                    borderRadius: '8px',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '14px',
                    color: '#374151'
                  }}
                  onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                  onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                >
                  🤖 AI 스타일 추천
                </button>

                <button
                  onClick={() => { navigate('/community'); setIsMenuOpen(false); }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    border: 'none',
                    borderRadius: '8px',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '14px',
                    color: '#374151'
                  }}
                  onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                  onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                >
                  👥 커뮤니티
                </button>

                {user && user.role === 'admin' && (
                  <button
                    onClick={() => { handleAdminPage(); setIsMenuOpen(false); }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px',
                      border: 'none',
                      borderRadius: '8px',
                      backgroundColor: 'transparent',
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontSize: '14px',
                      color: '#dc2626'
                    }}
                    onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#fef2f2'}
                    onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                  >
                    ⚙️ 관리자 페이지
                  </button>
                )}
              </div>

              {/* 로그아웃 버튼 */}
              <div style={{
                marginTop: '32px',
                paddingTop: '16px',
                borderTop: '1px solid #e5e7eb'
              }}>
                <button
                  onClick={() => { handleLogOut(); setIsMenuOpen(false); }}
                  style={{
                    width: '100%',
                    backgroundColor: '#1f2937',
                    color: 'white',
                    padding: '12px',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '500',
                    cursor: 'pointer',
                    fontSize: '14px'
                  }}
                >
                  로그아웃
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;