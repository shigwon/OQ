import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { communityService } from '../services/communityService';
import type { CommunityPost, PaginatedResponse } from '../services/communityService';
import CommunityPostCard from '../components/Community/CommunityPostCard';
import useAuthStore from '../stores/authStore';
import Header from '../components/Navigation/Header';
import OQ_Logo from '../assets/logos/OQ_Logo_2.png';
import defaultProfile from '../assets/samples/per1.png';

const CommunityPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // 기본 프로필 이미지 설정
  const profileImage = user?.modelImg || defaultProfile;

  const loadPosts = async (page: number = 0, keyword: string = '') => {
    try {
      setLoading(true);
      setError(null);
      
      let response: PaginatedResponse<CommunityPost>;
      
      if (keyword.trim()) {
        response = await communityService.searchPosts(keyword, page, 10);
        setIsSearching(true);
      } else {
        response = await communityService.getPosts(page, 10);
        setIsSearching(false);
      }
      
      setPosts(response.content);
      setCurrentPage(response.number);
      setTotalPages(response.totalPages);
    } catch (err) {
      setError('게시글을 불러오는데 실패했습니다.');
      console.error('게시글 로딩 실패:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPosts();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(0);
    loadPosts(0, searchKeyword);
  };

  const handleClearSearch = () => {
    setSearchKeyword('');
    setCurrentPage(0);
    loadPosts(0, '');
  };

  const handlePageChange = (page: number) => {
    loadPosts(page, isSearching ? searchKeyword : '');
  };

  const handlePostClick = (postId: number) => {
    navigate(`/community/post/${postId}`);
  };

  const handleCreatePost = () => {
    navigate('/community/create');
  };

  if (loading && posts.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">게시글을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#050635', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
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
              }}>커뮤니티</h1>
              <p style={{
                fontSize: '14px',
                color: '#6b7280',
                margin: 0
              }}>Fashion Community</p>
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
                backgroundColor: '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'background-color 0.2s'
              }}
              onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#1d4ed8'}
              onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#2563eb'}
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
                    cursor: 'pointer'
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
                  onClick={() => { handleCreatePost(); setIsMenuOpen(false); }}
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
              </div>

              {/* 로그아웃 버튼 */}
              <div style={{
                marginTop: '32px',
                paddingTop: '16px',
                borderTop: '1px solid #e5e7eb'
              }}>
                <button
                  onClick={() => { logout(); navigate('/login'); setIsMenuOpen(false); }}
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

      {/* === 메인 콘텐츠 === */}
      <main style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '32px 24px'
      }}>
        {/* === 커뮤니티 섹션 === */}
        <section style={{
          backgroundColor: 'rgba(255, 255, 255, 0.05)',
          borderRadius: '16px',
          padding: '40px',
          marginBottom: '48px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(10px)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '32px'
          }}>
            <div>
              <h1 style={{
                fontSize: '36px',
                fontWeight: 'bold',
                color: '#ffffff',
                margin: 0,
                marginBottom: '8px'
              }}>커뮤니티</h1>
              <p style={{
                fontSize: '16px',
                color: '#94a3b8',
                margin: 0
              }}>
                추천받은 옷차림을 공유하고 소통해보세요
              </p>
            </div>
            <button
              onClick={handleCreatePost}
              style={{
                padding: '12px 24px',
                backgroundColor: '#2563eb',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'background-color 0.2s',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
              onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#1d4ed8'}
              onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#2563eb'}
            >
              <svg style={{ width: '20px', height: '20px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              글쓰기
            </button>
          </div>

          {/* 검색 */}
          <div style={{ marginBottom: '32px' }}>
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '12px' }}>
              <div style={{ flex: 1, position: 'relative' }}>
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="제목이나 내용으로 검색..."
                  style={{
                    width: '100%',
                    paddingLeft: '48px',
                    paddingRight: '16px',
                    paddingTop: '12px',
                    paddingBottom: '12px',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    color: '#ffffff',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                />
                <svg 
                  style={{
                    position: 'absolute',
                    left: '16px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    width: '20px',
                    height: '20px',
                    color: '#94a3b8'
                  }}
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <button
                type="submit"
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#2563eb',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#1d4ed8'}
                onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#2563eb'}
              >
                검색
              </button>
              {isSearching && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  style={{
                    padding: '12px 16px',
                    backgroundColor: '#6b7280',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '14px',
                    fontWeight: '500',
                    cursor: 'pointer',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#4b5563'}
                  onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#6b7280'}
                >
                  초기화
                </button>
              )}
            </form>
          </div>

          {/* 검색 결과 표시 */}
          {isSearching && (
            <div style={{
              marginBottom: '24px',
              padding: '16px',
              backgroundColor: 'rgba(37, 99, 235, 0.1)',
              borderRadius: '8px',
              border: '1px solid rgba(37, 99, 235, 0.2)'
            }}>
              <p style={{
                color: '#60a5fa',
                margin: 0,
                fontSize: '14px'
              }}>
                "<span style={{ fontWeight: '500' }}>{searchKeyword}</span>" 검색 결과 {posts.length}개
              </p>
            </div>
          )}

          {/* 에러 메시지 */}
          {error && (
            <div style={{
              marginBottom: '24px',
              padding: '16px',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '8px'
            }}>
              <p style={{
                color: '#991b1b',
                margin: 0,
                fontSize: '14px'
              }}>{error}</p>
            </div>
          )}

          {/* 게시글 목록 */}
          {posts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 0' }}>
              <div style={{
                width: '64px',
                height: '64px',
                margin: '0 auto 16px',
                backgroundColor: '#e5e7eb',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <svg style={{ width: '32px', height: '32px', color: '#9ca3af' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10m0 0V6a2 2 0 00-2-2H9a2 2 0 00-2 2v2m10 0v10a2 2 0 01-2 2H9a2 2 0 01-2-2V8m10 0H7" />
                </svg>
              </div>
              <h3 style={{
                fontSize: '18px',
                fontWeight: '500',
                color: '#111827',
                margin: '0 0 8px 0'
              }}>
                {isSearching ? '검색 결과가 없습니다' : '아직 게시글이 없습니다'}
              </h3>
              <p style={{
                color: '#6b7280',
                margin: '0 0 16px 0',
                fontSize: '14px'
              }}>
                {isSearching ? '다른 키워드로 검색해보세요' : '첫 번째 게시글을 작성해보세요!'}
              </p>
              {!isSearching && (
                <button
                  onClick={handleCreatePost}
                  style={{
                    padding: '12px 24px',
                    backgroundColor: '#2563eb',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '14px',
                    fontWeight: '500',
                    cursor: 'pointer',
                    transition: 'background-color 0.2s'
                  }}
                  onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#1d4ed8'}
                  onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#2563eb'}
                >
                  첫 글 작성하기
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {posts.map((post) => (
                <CommunityPostCard
                  key={post.postId}
                  post={post}
                  onClick={() => handlePostClick(post.postId)}
                />
              ))}
            </div>
          )}
        </section>

        {/* 페이지네이션 */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '32px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 0}
                style={{
                  padding: '8px 16px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  backgroundColor: 'white',
                  color: '#374151',
                  cursor: currentPage === 0 ? 'not-allowed' : 'pointer',
                  opacity: currentPage === 0 ? 0.5 : 1,
                  fontSize: '14px',
                  transition: 'background-color 0.2s'
                }}
                onMouseOver={(e) => {
                  if (currentPage !== 0) {
                    (e.target as HTMLElement).style.backgroundColor = '#f9fafb';
                  }
                }}
                onMouseOut={(e) => {
                  if (currentPage !== 0) {
                    (e.target as HTMLElement).style.backgroundColor = 'white';
                  }
                }}
              >
                이전
              </button>
              
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const startPage = Math.max(0, currentPage - 2);
                const pageNumber = startPage + i;
                
                if (pageNumber >= totalPages) return null;
                
                const isActive = currentPage === pageNumber;
                
                return (
                  <button
                    key={pageNumber}
                    onClick={() => handlePageChange(pageNumber)}
                    style={{
                      padding: '8px 16px',
                      border: isActive ? '1px solid #2563eb' : '1px solid #d1d5db',
                      borderRadius: '8px',
                      backgroundColor: isActive ? '#2563eb' : 'white',
                      color: isActive ? 'white' : '#374151',
                      cursor: 'pointer',
                      fontSize: '14px',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={(e) => {
                      if (!isActive) {
                        (e.target as HTMLElement).style.backgroundColor = '#f9fafb';
                      }
                    }}
                    onMouseOut={(e) => {
                      if (!isActive) {
                        (e.target as HTMLElement).style.backgroundColor = 'white';
                      }
                    }}
                  >
                    {pageNumber + 1}
                  </button>
                );
              })}
              
              <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages - 1}
                style={{
                  padding: '8px 16px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  backgroundColor: 'white',
                  color: '#374151',
                  cursor: currentPage === totalPages - 1 ? 'not-allowed' : 'pointer',
                  opacity: currentPage === totalPages - 1 ? 0.5 : 1,
                  fontSize: '14px',
                  transition: 'background-color 0.2s'
                }}
                onMouseOver={(e) => {
                  if (currentPage !== totalPages - 1) {
                    (e.target as HTMLElement).style.backgroundColor = '#f9fafb';
                  }
                }}
                onMouseOut={(e) => {
                  if (currentPage !== totalPages - 1) {
                    (e.target as HTMLElement).style.backgroundColor = 'white';
                  }
                }}
              >
                다음
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default CommunityPage;