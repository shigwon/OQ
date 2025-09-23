import React from 'react';
import type { CommunityPost } from '../../services/communityService';

interface CommunityPostCardProps {
  post: CommunityPost;
  onClick: () => void;
}

const CommunityPostCard: React.FC<CommunityPostCardProps> = ({ post, onClick }) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInMinutes < 1) return '방금 전';
    if (diffInMinutes < 60) return `${diffInMinutes}분 전`;
    if (diffInHours < 24) return `${diffInHours}시간 전`;
    if (diffInDays < 7) return `${diffInDays}일 전`;
    
    return date.toLocaleDateString();
  };

  return (
    <div
      className="rounded-lg shadow-md hover:shadow-lg transition-shadow cursor-pointer p-6"
      style={{
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(255, 255, 255, 0.1)'
      }}
      onClick={onClick}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden" style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}>
            {post.user.modelImg ? (
              <img
                src={post.user.modelImg}
                alt={post.user.nickName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm font-medium" style={{ color: '#ffffff' }}>
                {post.user.nickName.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          <div>
            <h4 className="font-medium" style={{ color: '#ffffff' }}>
              {post.user.nickName}
            </h4>
            <p className="text-sm" style={{ color: '#94a3b8' }}>
              {formatDate(post.createdAt)}
            </p>
          </div>
        </div>
      </div>

      <h3 className="text-xl font-semibold mb-2 line-clamp-2" style={{ color: '#ffffff' }}>
        {post.title}
      </h3>

      <p className="mb-4 line-clamp-3" style={{ color: '#ffffff' }}>
        {post.content}
      </p>

      {post.imageUrl && (
        <div className="mb-4">
          <img
            src={post.imageUrl}
            alt="게시글 이미지"
            className="w-full max-h-64 object-cover rounded-lg"
          />
        </div>
      )}

      <div className="flex items-center justify-between text-sm" style={{ color: '#94a3b8' }}>
        <div className="flex items-center space-x-4">
          <span className="flex items-center space-x-1">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
            </svg>
            <span>{post.likeCount}</span>
          </span>
          
          <span className="flex items-center space-x-1">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" style={{ transform: 'rotate(180deg)' }}>
              <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
            </svg>
            <span>{post.dislikeCount}</span>
          </span>
          
          <span className="flex items-center space-x-1">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
            </svg>
            <span>{post.commentCount}</span>
          </span>
          
          <span className="flex items-center space-x-1">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
              <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
            </svg>
            <span>{post.viewCount}</span>
          </span>
        </div>
      </div>
    </div>
  );
};

export default CommunityPostCard;