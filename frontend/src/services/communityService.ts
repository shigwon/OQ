const API_BASE_URL = `${import.meta.env.VITE_API_BASE_URL}/api`;

export interface CommunityPost {
  postId: number;
  title: string;
  content: string;
  imageUrl?: string;
  likeCount: number;
  dislikeCount: number;
  commentCount: number;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  user: {
    userId: number;
    nickName: string;
    modelImg?: string;
  };
  isLiked?: boolean;
  isDisliked?: boolean;
}

export interface Comment {
  commentId: number;
  content: string;
  imageUrl?: string;
  likeCount: number;
  dislikeCount: number;
  createdAt: string;
  updatedAt: string;
  user: {
    userId: number;
    nickName: string;
    modelImg?: string;
  };
  parentCommentId?: number;
  replies: Comment[];
  isLiked?: boolean;
  isDisliked?: boolean;
}

export interface CreatePostRequest {
  title: string;
  content: string;
  imageUrl?: string;
}

export interface CreateCommentRequest {
  content: string;
  imageUrl?: string;
  parentCommentId?: number;
}

export interface LikeRequest {
  likeType: 'LIKE' | 'DISLIKE';
}

export interface PaginatedResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
}

class CommunityService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('accessToken');
    return {
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json',
    };
  }

  private getUploadHeaders(): HeadersInit {
    const token = localStorage.getItem('accessToken');
    return {
      'Authorization': token ? `Bearer ${token}` : '',
    };
  }

  // 게시글 관련 API
  async createPost(postData: CreatePostRequest): Promise<CommunityPost> {
    const response = await fetch(`${API_BASE_URL}/community/posts`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(postData),
    });

    if (!response.ok) {
      throw new Error('게시글 작성에 실패했습니다.');
    }

    return response.json();
  }

  async getPosts(page: number = 0, size: number = 10): Promise<PaginatedResponse<CommunityPost>> {
    const response = await fetch(`${API_BASE_URL}/community/posts?page=${page}&size=${size}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('게시글 목록을 불러오는데 실패했습니다.');
    }

    return response.json();
  }

  async getPostById(postId: number): Promise<CommunityPost> {
    const response = await fetch(`${API_BASE_URL}/community/posts/${postId}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('게시글을 불러오는데 실패했습니다.');
    }

    return response.json();
  }

  async incrementViewCount(postId: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/community/posts/${postId}/view`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('조회수 증가에 실패했습니다.');
    }
  }

  async getPostsByUserId(userId: number, page: number = 0, size: number = 10): Promise<PaginatedResponse<CommunityPost>> {
    const response = await fetch(`${API_BASE_URL}/community/posts/user/${userId}?page=${page}&size=${size}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('사용자 게시글을 불러오는데 실패했습니다.');
    }

    return response.json();
  }

  async searchPosts(keyword: string, page: number = 0, size: number = 10): Promise<PaginatedResponse<CommunityPost>> {
    const response = await fetch(`${API_BASE_URL}/community/posts/search?keyword=${encodeURIComponent(keyword)}&page=${page}&size=${size}`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('게시글 검색에 실패했습니다.');
    }

    return response.json();
  }

  async updatePost(postId: number, postData: CreatePostRequest): Promise<CommunityPost> {
    const response = await fetch(`${API_BASE_URL}/community/posts/${postId}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(postData),
    });

    if (!response.ok) {
      throw new Error('게시글 수정에 실패했습니다.');
    }

    return response.json();
  }

  async deletePost(postId: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/community/posts/${postId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('게시글 삭제에 실패했습니다.');
    }
  }

  async togglePostLike(postId: number, likeType: 'LIKE' | 'DISLIKE'): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/community/posts/${postId}/like`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ likeType }),
    });

    if (!response.ok) {
      throw new Error('좋아요/싫어요 처리에 실패했습니다.');
    }
  }

  // 댓글 관련 API
  async createComment(postId: number, commentData: CreateCommentRequest): Promise<Comment> {
    const response = await fetch(`${API_BASE_URL}/community/posts/${postId}/comments`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(commentData),
    });

    if (!response.ok) {
      throw new Error('댓글 작성에 실패했습니다.');
    }

    return response.json();
  }

  async getComments(postId: number): Promise<Comment[]> {
    const response = await fetch(`${API_BASE_URL}/community/posts/${postId}/comments`, {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('댓글을 불러오는데 실패했습니다.');
    }

    return response.json();
  }

  async updateComment(postId: number, commentId: number, commentData: CreateCommentRequest): Promise<Comment> {
    const response = await fetch(`${API_BASE_URL}/community/posts/${postId}/comments/${commentId}`, {
      method: 'PUT',
      headers: this.getAuthHeaders(),
      body: JSON.stringify(commentData),
    });

    if (!response.ok) {
      throw new Error('댓글 수정에 실패했습니다.');
    }

    return response.json();
  }

  async deleteComment(postId: number, commentId: number): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/community/posts/${postId}/comments/${commentId}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('댓글 삭제에 실패했습니다.');
    }
  }

  async toggleCommentLike(postId: number, commentId: number, likeType: 'LIKE' | 'DISLIKE'): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/community/posts/${postId}/comments/${commentId}/like`, {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ likeType }),
    });

    if (!response.ok) {
      throw new Error('댓글 좋아요/싫어요 처리에 실패했습니다.');
    }
  }

  // 이미지 업로드 API
  async uploadPostImage(file: File): Promise<{ imageUrl: string; message: string }> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/community/images/post`, {
      method: 'POST',
      headers: this.getUploadHeaders(),
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: '이미지 업로드에 실패했습니다.' }));
      throw new Error(errorData.error || '이미지 업로드에 실패했습니다.');
    }

    return response.json();
  }

  async uploadCommentImage(file: File): Promise<{ imageUrl: string; message: string }> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/community/images/comment`, {
      method: 'POST',
      headers: this.getUploadHeaders(),
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: '이미지 업로드에 실패했습니다.' }));
      throw new Error(errorData.error || '이미지 업로드에 실패했습니다.');
    }

    return response.json();
  }

  async deleteImage(imageUrl: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/community/images?imageUrl=${encodeURIComponent(imageUrl)}`, {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('이미지 삭제에 실패했습니다.');
    }
  }
}

export const communityService = new CommunityService();