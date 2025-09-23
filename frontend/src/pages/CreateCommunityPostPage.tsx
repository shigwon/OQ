import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { communityService } from '../services/communityService';
import useAuthStore from '../stores/authStore';

const CreateCommunityPostPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert('파일 크기는 10MB를 초과할 수 없습니다.');
        return;
      }

      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type)) {
        alert('지원하는 이미지 형식: JPG, PNG, GIF, WebP');
        return;
      }

      setImageFile(file);
      
      const reader = new FileReader();
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title.trim()) {
      alert('제목을 입력해주세요.');
      return;
    }
    
    if (!content.trim()) {
      alert('내용을 입력해주세요.');
      return;
    }

    setIsSubmitting(true);

    try {
      let imageUrl = '';
      
      if (imageFile) {
        setIsUploading(true);
        const uploadResponse = await communityService.uploadPostImage(imageFile);
        imageUrl = uploadResponse.imageUrl;
        setIsUploading(false);
      }

      const post = await communityService.createPost({
        title: title.trim(),
        content: content.trim(),
        imageUrl: imageUrl || undefined,
      });

      navigate(`/community/post/${post.postId}`);
    } catch (error) {
      console.error('게시글 작성 실패:', error);
      alert('게시글 작성에 실패했습니다.');
    } finally {
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  const handleCancel = () => {
    if (title.trim() || content.trim() || imageFile) {
      if (confirm('작성 중인 내용이 사라집니다. 정말 나가시겠습니까?')) {
        navigate('/community');
      }
    } else {
      navigate('/community');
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
              <span className="text-gray-400">|</span>
              <span className="text-lg" style={{ color: '#6b7280' }}>글쓰기</span>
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
        {/* 헤더 */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold" style={{ color: '#ffffff' }}>글쓰기</h1>
            <p className="mt-2" style={{ color: '#94a3b8' }}>
              추천받은 옷차림을 공유해보세요
            </p>
          </div>
          <button
            onClick={handleCancel}
            className="px-4 py-2 transition-colors"
            style={{ color: '#94a3b8' }}
            onMouseEnter={(e) => e.currentTarget.style.color = '#ffffff'}
            onMouseLeave={(e) => e.currentTarget.style.color = '#94a3b8'}
            disabled={isSubmitting}
          >
            취소
          </button>
        </div>

        {/* 작성 폼 */}
        <div className="rounded-lg shadow-md p-8" style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 제목 */}
            <div>
              <label htmlFor="title" className="block text-sm font-medium mb-2" style={{ color: '#ffffff' }}>
                제목 *
              </label>
              <input
                type="text"
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="제목을 입력하세요"
                className="w-full px-4 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#ffffff'
                }}
                disabled={isSubmitting}
                maxLength={200}
              />
              <p className="text-sm mt-1" style={{ color: '#94a3b8' }}>
                {title.length}/200
              </p>
            </div>

            {/* 내용 */}
            <div>
              <label htmlFor="content" className="block text-sm font-medium mb-2" style={{ color: '#ffffff' }}>
                내용 *
              </label>
              <textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="추천받은 옷차림이나 스타일에 대해 자세히 설명해주세요.&#10;&#10;- 어떤 상황에서 추천받았는지&#10;- 실제로 입어본 후기&#10;- 다른 사람들에게 추천하고 싶은 포인트 등"
                className="w-full px-4 py-3 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#ffffff'
                }}
                rows={12}
                disabled={isSubmitting}
              />
              <p className="text-sm mt-1" style={{ color: '#94a3b8' }}>
                {content.length}자
              </p>
            </div>

            {/* 이미지 업로드 */}
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: '#ffffff' }}>
                이미지 첨부
              </label>
              
              {imagePreview ? (
                <div className="space-y-4">
                  <div className="relative inline-block">
                    <img
                      src={imagePreview}
                      alt="미리보기"
                      className="max-w-md max-h-80 object-cover rounded-lg"
                      style={{ border: '1px solid rgba(255, 255, 255, 0.1)' }}
                    />
                    <button
                      type="button"
                      onClick={removeImage}
                      className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600"
                      disabled={isSubmitting}
                    >
                      ×
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-lg transition-colors"
                    style={{
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#ffffff',
                      backgroundColor: 'transparent'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    disabled={isSubmitting}
                  >
                    다른 이미지 선택
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors"
                  style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.2)'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)'}
                >
                  <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <p className="mb-2" style={{ color: '#94a3b8' }}>클릭하여 이미지를 업로드하세요</p>
                  <p className="text-sm" style={{ color: '#94a3b8' }}>
                    JPG, PNG, GIF, WebP (최대 10MB)
                  </p>
                </div>
              )}
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                onChange={handleImageSelect}
                className="hidden"
              />
            </div>

            {/* 제출 버튼 */}
            <div className="flex justify-end space-x-4 pt-6" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
              <button
                type="button"
                onClick={handleCancel}
                className="px-6 py-3 rounded-lg transition-colors"
                style={{
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  color: '#ffffff',
                  backgroundColor: 'transparent'
                }}
                onMouseEnter={(e) => !isSubmitting && (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                disabled={isSubmitting}
              >
                취소
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isUploading || !title.trim() || !content.trim()}
                className="px-8 py-3 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
                style={{ backgroundColor: '#2563eb' }}
                onMouseEnter={(e) => !(isSubmitting || isUploading || !title.trim() || !content.trim()) && (e.currentTarget.style.backgroundColor = '#1d4ed8')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#2563eb')}
              >
                {isUploading ? '이미지 업로드 중...' : isSubmitting ? '게시글 작성 중...' : '게시글 작성'}
              </button>
            </div>
          </form>
        </div>

        {/* 작성 가이드 */}
        <div className="mt-8 rounded-lg p-6" style={{ backgroundColor: 'rgba(37, 99, 235, 0.1)', border: '1px solid rgba(37, 99, 235, 0.2)' }}>
          <h3 className="text-lg font-medium mb-3" style={{ color: '#60a5fa' }}>
            💡 좋은 게시글 작성 팁
          </h3>
          <ul className="space-y-2" style={{ color: '#93c5fd' }}>
            <li>• 실제로 입어본 옷차림 사진을 올려주세요</li>
            <li>• 어떤 상황에서 추천받았는지 구체적으로 설명해주세요</li>
            <li>• 입어본 후의 솔직한 느낌과 평가를 공유해주세요</li>
            <li>• 다른 사람들에게 도움이 될 만한 팁을 포함해주세요</li>
            <li>• 존중하는 마음으로 건전한 내용을 작성해주세요</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default CreateCommunityPostPage;