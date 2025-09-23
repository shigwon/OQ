import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { communityService } from '../services/communityService';
import type { CommunityPost, Comment } from '../services/communityService';
import CommentItem from '../components/Community/CommentItem';
import CommentForm from '../components/Community/CommentForm';
import useAuthStore from '../stores/authStore';

const CommunityPostDetailPage: React.FC = () => {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  
  const [post, setPost] = useState<CommunityPost | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [hasIncrementedView, setHasIncrementedView] = useState(false);

  useEffect(() => {
    if (user?.userId) {
      setCurrentUserId(user.userId);
    }
  }, [user]);

  useEffect(() => {
    if (postId) {
      loadPostDetail(true); // 처음 로드할 때만 조회수 증가
      loadComments();
    }
  }, [postId]);

  const loadPostDetail = async (shouldIncrementView: boolean = false) => {
    if (!postId) return;
    
    try {
      setLoading(true);
      const postData = await communityService.getPostById(parseInt(postId));
      setPost(postData);
      
      // 처음 로드할 때만 조회수 증가
      if (shouldIncrementView && !hasIncrementedView) {
        setHasIncrementedView(true);
        await communityService.incrementViewCount(parseInt(postId));
        // 조회수 증가 후 다시 불러오기
        const updatedPostData = await communityService.getPostById(parseInt(postId));
        setPost(updatedPostData);
      }
    } catch (err) {
      setError('게시글을 불러오는데 실패했습니다.');
      console.error('게시글 로딩 실패:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadComments = async () => {
    if (!postId) return;
    
    try {
      const commentsData = await communityService.getComments(parseInt(postId));
      setComments(commentsData);
    } catch (err) {
      console.error('댓글 로딩 실패:', err);
    }
  };

  const handlePostLike = async (likeType: 'LIKE' | 'DISLIKE') => {
    if (!post || !currentUserId) return;
    
    try {
      await communityService.togglePostLike(post.postId, likeType);
      await loadPostDetail(false); // 좋아요 처리 시에는 조회수 증가하지 않음
    } catch (err) {
      console.error('좋아요 처리 실패:', err);
      alert('좋아요 처리에 실패했습니다.');
    }
  };

  const handleCommentLike = async (commentId: number, likeType: 'LIKE' | 'DISLIKE') => {
    if (!post || !currentUserId) return;
    
    try {
      await communityService.toggleCommentLike(post.postId, commentId, likeType);
      await loadComments(); // 댓글 다시 로드하여 좋아요 상태 업데이트
    } catch (err) {
      console.error('댓글 좋아요 처리 실패:', err);
      alert('댓글 좋아요 처리에 실패했습니다.');
    }
  };

  const handleCommentCreated = () => {
    loadComments();
    setReplyingTo(null);
  };

  const handleCommentEdit = async (commentId: number, content: string, imageUrl?: string) => {
    if (!post) return;
    
    try {
      await communityService.updateComment(post.postId, commentId, {
        content,
        imageUrl,
      });
      await loadComments();
    } catch (err) {
      console.error('댓글 수정 실패:', err);
      alert('댓글 수정에 실패했습니다.');
    }
  };

  const handleCommentDelete = async (commentId: number) => {
    if (!post || !confirm('댓글을 삭제하시겠습니까?')) return;
    
    try {
      await communityService.deleteComment(post.postId, commentId);
      await loadComments();
      await loadPostDetail(); // 댓글 수 업데이트를 위해 게시글도 다시 로드
    } catch (err) {
      console.error('댓글 삭제 실패:', err);
      alert('댓글 삭제에 실패했습니다.');
    }
  };

  const handleReply = (parentCommentId: number) => {
    setReplyingTo(parentCommentId);
  };

  const handlePostEdit = () => {
    if (post) {
      navigate(`/community/edit/${post.postId}`);
    }
  };

  const handlePostDelete = async () => {
    if (!post || !confirm('게시글을 삭제하시겠습니까?')) return;
    
    try {
      await communityService.deletePost(post.postId);
      navigate('/community');
    } catch (err) {
      console.error('게시글 삭제 실패:', err);
      alert('게시글 삭제에 실패했습니다.');
    }
  };

  const handleLogOut = async () => {
    try {
      logout();
      navigate("/login");
    } catch (err) {
      console.error("로그아웃 실패:", err);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#050635' }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-400">게시글을 불러오는 중...</p>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#050635' }}>
        <div className="text-center">
          <p className="text-red-400 mb-4">{error || '게시글을 찾을 수 없습니다.'}</p>
          <button
            onClick={() => navigate('/community')}
            className="px-6 py-3 text-white rounded-lg transition-colors"
            style={{ backgroundColor: '#2563eb' }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1d4ed8'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#2563eb'}
          >
            커뮤니티로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  const isOwner = currentUserId === post.user.userId;

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#050635' }}>
      {/* 네비게이션 바 */}
      <header className="bg-white border-b shadow-sm" style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}>
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* 왼쪽: 로고/브랜드 */}
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/main')}
                className="text-2xl font-bold transition-colors"
                style={{ color: '#111827' }}
                onMouseEnter={(e) => e.currentTarget.style.color = '#2563eb'}
                onMouseLeave={(e) => e.currentTarget.style.color = '#111827'}
              >
                Fashion
              </button>
              <span className="text-gray-400">|</span>
              <button
                onClick={() => navigate('/community')}
                className="text-xl font-semibold transition-colors"
                style={{ color: '#374151' }}
                onMouseEnter={(e) => e.currentTarget.style.color = '#2563eb'}
                onMouseLeave={(e) => e.currentTarget.style.color = '#374151'}
              >
                커뮤니티
              </button>
            </div>

            {/* 오른쪽: 사용자 메뉴 */}
            <div className="flex items-center space-x-4">
              <div className="relative">
                <button
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="flex items-center space-x-2"
                  style={{ color: '#374151' }}
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: '#e5e7eb' }}>
                    <span className="text-sm font-medium">
                      {user?.name?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  </div>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* 드롭다운 메뉴 */}
                {isMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg z-50" style={{ border: '1px solid #e5e7eb' }}>
                    <div className="py-2">
                      <div className="px-4 py-2" style={{ borderBottom: '1px solid #e5e7eb' }}>
                        <p className="text-sm font-medium" style={{ color: '#111827' }}>{user?.name}</p>
                        <p className="text-xs" style={{ color: '#6b7280' }}>{user?.email}</p>
                      </div>
                      
                      <button
                        onClick={() => { navigate('/main'); setIsMenuOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm flex items-center space-x-2 transition-colors"
                        style={{ color: '#374151' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <span>🏠</span>
                        <span>메인 페이지</span>
                      </button>
                      
                      <button
                        onClick={() => { navigate('/community'); setIsMenuOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm flex items-center space-x-2 transition-colors"
                        style={{ color: '#374151' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <span>👥</span>
                        <span>커뮤니티</span>
                      </button>
                      
                      <button
                        onClick={() => { navigate('/me'); setIsMenuOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm flex items-center space-x-2 transition-colors"
                        style={{ color: '#374151' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <span>👤</span>
                        <span>내 프로필</span>
                      </button>
                      
                      <button
                        onClick={() => { navigate('/chat'); setIsMenuOpen(false); }}
                        className="w-full text-left px-4 py-2 text-sm flex items-center space-x-2 transition-colors"
                        style={{ color: '#374151' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <span>🤖</span>
                        <span>AI 스타일 추천</span>
                      </button>
                      
                      <div className="mt-2 pt-2" style={{ borderTop: '1px solid #e5e7eb' }}>
                        <button
                          onClick={() => { handleLogOut(); setIsMenuOpen(false); }}
                          className="w-full text-left px-4 py-2 text-sm flex items-center space-x-2 transition-colors"
                          style={{ color: '#dc2626' }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                        >
                          <span>🚪</span>
                          <span>로그아웃</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* 뒤로가기 버튼 */}
        <button
          onClick={() => navigate('/community')}
          className="mb-6 flex items-center space-x-2 transition-colors"
          style={{ color: '#94a3b8' }}
          onMouseEnter={(e) => e.currentTarget.style.color = '#ffffff'}
          onMouseLeave={(e) => e.currentTarget.style.color = '#94a3b8'}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span>커뮤니티로 돌아가기</span>
        </button>

        {/* 게시글 */}
        <div className="rounded-lg shadow-md p-8 mb-8" style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 rounded-full flex items-center justify-center overflow-hidden" style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}>
                {post.user.modelImg ? (
                  <img
                    src={post.user.modelImg}
                    alt={post.user.nickName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-lg font-medium" style={{ color: '#ffffff' }}>
                    {post.user.nickName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div>
                <h4 className="font-semibold" style={{ color: '#ffffff' }}>
                  {post.user.nickName}
                </h4>
                <p className="text-sm" style={{ color: '#94a3b8' }}>
                  {formatDate(post.createdAt)}
                  {post.createdAt !== post.updatedAt && ' (수정됨)'}
                </p>
              </div>
            </div>
            
            {isOwner && (
              <div className="flex space-x-2">
                <button
                  onClick={handlePostEdit}
                  className="px-4 py-2 transition-colors"
                  style={{ color: '#2563eb' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = '#1d4ed8'}
                  onMouseLeave={(e) => e.currentTarget.style.color = '#2563eb'}
                >
                  수정
                </button>
                <button
                  onClick={handlePostDelete}
                  className="px-4 py-2 transition-colors"
                  style={{ color: '#dc2626' }}
                  onMouseEnter={(e) => e.currentTarget.style.color = '#b91c1c'}
                  onMouseLeave={(e) => e.currentTarget.style.color = '#dc2626'}
                >
                  삭제
                </button>
              </div>
            )}
          </div>

          <h1 className="text-3xl font-bold mb-4" style={{ color: '#ffffff' }}>
            {post.title}
          </h1>

          <div className="prose max-w-none mb-6">
            <p className="whitespace-pre-wrap" style={{ color: '#ffffff' }}>
              {post.content}
            </p>
          </div>

          {post.imageUrl && (
            <div className="mb-6">
              <img
                src={post.imageUrl}
                alt="게시글 이미지"
                className="w-full max-h-96 object-cover rounded-lg"
              />
            </div>
          )}

          <div className="flex items-center justify-between pt-4" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
            <div className="flex items-center space-x-6">
              <button
                onClick={() => handlePostLike('LIKE')}
                className="flex items-center space-x-2 transition-colors"
                style={{ color: post.isLiked ? '#ef4444' : '#94a3b8' }}
                onMouseEnter={(e) => !post.isLiked && (e.currentTarget.style.color = '#ef4444')}
                onMouseLeave={(e) => !post.isLiked && (e.currentTarget.style.color = '#94a3b8')}
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
                </svg>
                <span>{post.likeCount}</span>
              </button>

              <button
                onClick={() => handlePostLike('DISLIKE')}
                className="flex items-center space-x-2 transition-colors"
                style={{ color: post.isDisliked ? '#2563eb' : '#94a3b8' }}
                onMouseEnter={(e) => !post.isDisliked && (e.currentTarget.style.color = '#2563eb')}
                onMouseLeave={(e) => !post.isDisliked && (e.currentTarget.style.color = '#94a3b8')}
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" style={{ transform: 'rotate(180deg)' }}>
                  <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
                </svg>
                <span>{post.dislikeCount}</span>
              </button>

              <span className="flex items-center space-x-2" style={{ color: '#94a3b8' }}>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                </svg>
                <span>{post.commentCount}</span>
              </span>

              <span className="flex items-center space-x-2" style={{ color: '#94a3b8' }}>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                </svg>
                <span>{post.viewCount}</span>
              </span>
            </div>
          </div>
        </div>

        {/* 댓글 섹션 */}
        <div className="rounded-lg shadow-md p-6" style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
          <h2 className="text-xl font-semibold mb-6" style={{ color: '#ffffff' }}>
            댓글 {comments.length}개
          </h2>

          {/* 댓글 작성 폼 */}
          {currentUserId && (
            <div className="mb-8">
              <CommentForm
                postId={post.postId}
                onCommentCreated={handleCommentCreated}
              />
            </div>
          )}

          {/* 댓글 목록 */}
          <div className="space-y-6">
            {comments.length === 0 ? (
              <div className="text-center py-8">
                <p style={{ color: '#94a3b8' }}>아직 댓글이 없습니다.</p>
                <p className="text-sm mt-2" style={{ color: '#6b7280' }}>
                  첫 번째 댓글을 작성해보세요!
                </p>
              </div>
            ) : (
              comments.map((comment) => (
                <div key={comment.commentId}>
                  <CommentItem
                    comment={comment}
                    postId={post.postId}
                    onLike={handleCommentLike}
                    onReply={handleReply}
                    onEdit={handleCommentEdit}
                    onDelete={handleCommentDelete}
                    currentUserId={currentUserId || undefined}
                  />
                  
                  {/* 답글 작성 폼 */}
                  {replyingTo === comment.commentId && currentUserId && (
                    <div className="ml-8 mt-4">
                      <CommentForm
                        postId={post.postId}
                        parentCommentId={comment.commentId}
                        onCommentCreated={handleCommentCreated}
                        onCancel={() => setReplyingTo(null)}
                        placeholder={`${comment.user.nickName}님에게 답글...`}
                      />
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommunityPostDetailPage;