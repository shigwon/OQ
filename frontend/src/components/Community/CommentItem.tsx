import React, { useState } from 'react';
import type { Comment } from '../../services/communityService';

interface CommentItemProps {
  comment: Comment;
  postId: number;
  onLike: (commentId: number, likeType: 'LIKE' | 'DISLIKE') => void;
  onReply: (parentCommentId: number) => void;
  onEdit: (commentId: number, content: string, imageUrl?: string) => void;
  onDelete: (commentId: number) => void;
  currentUserId?: number;
  isReply?: boolean;
}

const CommentItem: React.FC<CommentItemProps> = ({
  comment,
  postId,
  onLike,
  onReply,
  onEdit,
  onDelete,
  currentUserId,
  isReply = false,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const [showReplies, setShowReplies] = useState(false);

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

  const handleEdit = () => {
    if (editContent.trim()) {
      onEdit(comment.commentId, editContent, comment.imageUrl);
      setIsEditing(false);
    }
  };

  const handleCancelEdit = () => {
    setEditContent(comment.content);
    setIsEditing(false);
  };

  const isOwner = currentUserId === comment.user.userId;

  return (
    <div className={`${isReply ? 'ml-8 pl-4' : ''}`} style={isReply ? { borderLeft: '2px solid rgba(255, 255, 255, 0.1)' } : {}}>
      <div className="rounded-lg p-4" style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full flex items-center justify-center overflow-hidden" style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)' }}>
              {comment.user.modelImg ? (
                <img
                  src={comment.user.modelImg}
                  alt={comment.user.nickName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs font-medium" style={{ color: '#ffffff' }}>
                  {comment.user.nickName.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div>
              <h5 className="font-medium text-sm" style={{ color: '#ffffff' }}>
                {comment.user.nickName}
              </h5>
              <p className="text-xs" style={{ color: '#94a3b8' }}>
                {formatDate(comment.createdAt)}
              </p>
            </div>
          </div>
          
          {isOwner && (
            <div className="flex space-x-2">
              <button
                onClick={() => setIsEditing(true)}
                className="text-xs transition-colors"
                style={{ color: '#2563eb' }}
                onMouseEnter={(e) => e.currentTarget.style.color = '#1d4ed8'}
                onMouseLeave={(e) => e.currentTarget.style.color = '#2563eb'}
              >
                수정
              </button>
              <button
                onClick={() => onDelete(comment.commentId)}
                className="text-xs transition-colors"
                style={{ color: '#dc2626' }}
                onMouseEnter={(e) => e.currentTarget.style.color = '#b91c1c'}
                onMouseLeave={(e) => e.currentTarget.style.color = '#dc2626'}
              >
                삭제
              </button>
            </div>
          )}
        </div>

        {isEditing ? (
          <div className="space-y-3">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full p-3 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: '#ffffff'
              }}
              rows={3}
              placeholder="댓글을 입력하세요..."
            />
            <div className="flex space-x-2">
              <button
                onClick={handleEdit}
                className="px-4 py-2 text-white rounded-lg text-sm transition-colors"
                style={{ backgroundColor: '#2563eb' }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#1d4ed8'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#2563eb'}
              >
                수정
              </button>
              <button
                onClick={handleCancelEdit}
                className="px-4 py-2 text-white rounded-lg text-sm transition-colors"
                style={{ backgroundColor: '#6b7280' }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#4b5563'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#6b7280'}
              >
                취소
              </button>
            </div>
          </div>
        ) : (
          <>
            <p className="mb-3" style={{ color: '#ffffff' }}>
              {comment.content}
            </p>

            {comment.imageUrl && (
              <div className="mb-3">
                <img
                  src={comment.imageUrl}
                  alt="댓글 이미지"
                  className="max-w-xs max-h-48 object-cover rounded-lg"
                />
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4 text-sm">
                <button
                  onClick={() => onLike(comment.commentId, 'LIKE')}
                  className="flex items-center space-x-1 transition-colors"
                  style={{ color: comment.isLiked ? '#ef4444' : '#94a3b8' }}
                  onMouseEnter={(e) => !comment.isLiked && (e.currentTarget.style.color = '#ef4444')}
                  onMouseLeave={(e) => !comment.isLiked && (e.currentTarget.style.color = '#94a3b8')}
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
                  </svg>
                  <span>{comment.likeCount}</span>
                </button>

                <button
                  onClick={() => onLike(comment.commentId, 'DISLIKE')}
                  className="flex items-center space-x-1 transition-colors"
                  style={{ color: comment.isDisliked ? '#2563eb' : '#94a3b8' }}
                  onMouseEnter={(e) => !comment.isDisliked && (e.currentTarget.style.color = '#2563eb')}
                  onMouseLeave={(e) => !comment.isDisliked && (e.currentTarget.style.color = '#94a3b8')}
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" style={{ transform: 'rotate(180deg)' }}>
                    <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
                  </svg>
                  <span>{comment.dislikeCount}</span>
                </button>

                {!isReply && (
                  <button
                    onClick={() => onReply(comment.commentId)}
                    className="transition-colors"
                    style={{ color: '#94a3b8' }}
                    onMouseEnter={(e) => e.currentTarget.style.color = '#2563eb'}
                    onMouseLeave={(e) => e.currentTarget.style.color = '#94a3b8'}
                  >
                    답글
                  </button>
                )}
              </div>

              {comment.replies.length > 0 && !isReply && (
                <button
                  onClick={() => setShowReplies(!showReplies)}
                  className="text-sm hover:underline"
                  style={{ color: '#2563eb' }}
                >
                  {showReplies ? '답글 숨기기' : `답글 ${comment.replies.length}개 보기`}
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {showReplies && comment.replies.length > 0 && (
        <div className="mt-4 space-y-3">
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.commentId}
              comment={reply}
              postId={postId}
              onLike={onLike}
              onReply={onReply}
              onEdit={onEdit}
              onDelete={onDelete}
              currentUserId={currentUserId}
              isReply={true}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default CommentItem;