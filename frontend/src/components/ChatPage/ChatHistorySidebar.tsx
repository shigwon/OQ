import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../stores/authStore';
import api from '../../utils/api';
import OQLogo from '../../assets/logos/OQ_Logo_2.png';

interface ChatSession {
  chatSessionId: number;
  userId: number;
  chatSessionTitle: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ChatHistorySidebarProps {
  isExpanded: boolean;
  onToggle: () => void;
  currentSessionId: number | null;
  onSelectSession: (sessionId: number) => void;
  onNewChat: () => void;
}

function ChatHistorySidebar({
  isExpanded,
  onToggle,
  currentSessionId,
  onSelectSession,
  onNewChat
}: ChatHistorySidebarProps) {
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [sessionToDelete, setSessionToDelete] = useState<number | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const fetchChatSessions = useCallback(async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.get('/api/chat-sessions');
      setChatSessions(response.data || []);
    } catch (error) {
      console.error('채팅 세션 로드 실패:', error);
      setChatSessions([]);
    } finally {
      setIsLoading(false);
    }
  }, [user, navigate]);

  useEffect(() => {
    fetchChatSessions();
  }, [fetchChatSessions]);

  useEffect(() => {
    const handleNewChatCreated = () => {
      fetchChatSessions();
    };

    window.addEventListener('newChatCreated', handleNewChatCreated);
    return () => window.removeEventListener('newChatCreated', handleNewChatCreated);
  }, [fetchChatSessions]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      return '오늘';
    } else if (diffDays === 2) {
      return '어제';
    } else if (diffDays <= 7) {
      return `${diffDays - 1}일 전`;
    } else {
      return date.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
    }
  };

  const getTitleOrDefault = (session: ChatSession) => {
    return session.chatSessionTitle || `채팅 #${session.chatSessionId}`;
  };

  const handleDeleteSession = (sessionId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setSessionToDelete(sessionId);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!sessionToDelete) return;

    try {
      await api.delete(`/api/chat-sessions/${sessionToDelete}`);
      setChatSessions(prev => prev.filter(session => session.chatSessionId !== sessionToDelete));
      
      if (currentSessionId === sessionToDelete) {
        onNewChat();
      }
    } catch (error) {
      console.error('채팅 세션 삭제 실패:', error);
    } finally {
      setShowDeleteModal(false);
      setSessionToDelete(null);
    }
  };

  const cancelDelete = () => {
    setShowDeleteModal(false);
    setSessionToDelete(null);
  };

  const handleEditTitle = (sessionId: number, currentTitle: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(sessionId);
    setEditingTitle(currentTitle);
  };

  const handleSaveTitle = async (sessionId: number) => {
    if (!editingTitle.trim()) {
      handleCancelEdit();
      return;
    }

    try {
      await api.put(`/api/chat-sessions/${sessionId}`, {
        chatSessionTitle: editingTitle.trim()
      });

      setChatSessions(prev => 
        prev.map(session => 
          session.chatSessionId === sessionId 
            ? { ...session, chatSessionTitle: editingTitle.trim() }
            : session
        )
      );
    } catch (error) {
      console.error('제목 수정 실패:', error);
    } finally {
      setEditingSessionId(null);
      setEditingTitle('');
    }
  };

  const handleCancelEdit = () => {
    setEditingSessionId(null);
    setEditingTitle('');
  };

  const handleGenerateTitle = async (sessionId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    
    try {
      const response = await api.post(`/api/chat-sessions/${sessionId}/auto-title`);
      
      setChatSessions(prev => 
        prev.map(session => 
          session.chatSessionId === sessionId 
            ? { ...session, chatSessionTitle: response.data.chatSessionTitle }
            : session
        )
      );
    } catch (error) {
      console.error('제목 자동 생성 실패:', error);
    }
  };

  return (
    <>
      {/* 오버레이 배경 */}
      {isExpanded && (
        <div
          className="fixed inset-0 bg-black/50 z-40"
          onClick={onToggle}
        />
      )}
      
      {/* 사이드바 */}
      <div className={`
        fixed top-0 left-0 h-full bg-gradient-to-br from-emerald-100 via-teal-100 to-cyan-100 border-r border-emerald-200 flex flex-col transition-all duration-300 ease-in-out shadow-xl z-50 w-64
        ${isExpanded ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* 헤더 */}
        <div className="px-3 py-4 flex items-center justify-between border-b border-emerald-100">
          <img src={OQLogo} alt="OQ Logo" className="h-8" />
          <button
            onClick={onToggle}
            className="w-8 h-8 hover:bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-600 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 새 채팅 버튼 */}
        <div className="p-3">
          <button
            onClick={onNewChat}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-semibold transition-all hover:shadow-lg"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>새 채팅</span>
          </button>
        </div>

        {/* 채팅 기록 */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="px-3 py-2">
            <h3 className="text-xs font-semibold text-emerald-600 uppercase tracking-wide">
              채팅 기록
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto px-3 space-y-1">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-emerald-600"></div>
              </div>
            ) : chatSessions.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-gray-500 mb-2">채팅 기록이 없습니다</p>
                <p className="text-xs text-gray-400">새 채팅을 시작해보세요!</p>
              </div>
            ) : (
              chatSessions
                .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
                .map((session) => (
                  <div
                    key={session.chatSessionId}
                    onClick={() => onSelectSession(session.chatSessionId)}
                    className={`group relative flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all ${
                      currentSessionId === session.chatSessionId
                        ? 'bg-emerald-50 border border-emerald-200 shadow-sm'
                        : 'hover:bg-emerald-50'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        {editingSessionId === session.chatSessionId ? (
                          <input
                            type="text"
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            onBlur={() => handleSaveTitle(session.chatSessionId)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleSaveTitle(session.chatSessionId);
                              } else if (e.key === 'Escape') {
                                handleCancelEdit();
                              }
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="flex-1 text-sm px-1 py-0 border border-emerald-300 rounded focus:outline-none focus:border-emerald-500"
                            autoFocus
                          />
                        ) : (
                          <p className="text-sm font-medium text-gray-800 truncate">
                            {getTitleOrDefault(session)}
                          </p>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {formatDate(session.updatedAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                      {!session.chatSessionTitle && (
                        <button
                          onClick={(e) => handleGenerateTitle(session.chatSessionId, e)}
                          className="p-1 rounded hover:bg-blue-100 transition-all"
                          title="제목 자동 생성"
                        >
                          <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                        </button>
                      )}
                      <button
                        onClick={(e) => handleEditTitle(session.chatSessionId, getTitleOrDefault(session), e)}
                        className="p-1 rounded hover:bg-gray-100 transition-all"
                        title="제목 수정"
                      >
                        <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => handleDeleteSession(session.chatSessionId, e)}
                        className="p-1 rounded hover:bg-red-100 transition-all"
                        title="채팅 삭제"
                      >
                        <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>

        {/* 사용자 정보 */}
        <div className="p-3 border-t border-emerald-100">
          <div className="flex items-center gap-3 p-2 hover:bg-emerald-100 rounded-lg transition-all cursor-pointer">
            <div className="w-9 h-9 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {user?.nickName?.charAt(0) || '지'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-800 truncate">
                {user?.nickName || '지원'}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {user?.email || 'user@example.com'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 삭제 확인 모달 */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[60]">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full mx-4 shadow-2xl">
            <h3 className="text-lg font-bold text-gray-900 mb-3">
            채팅 삭제
          </h3>
          <p className="text-gray-600 mb-6">
            이 채팅 기록을 삭제하시겠습니까? 삭제된 채팅은 복구할 수 없습니다.
          </p>
          <div className="flex gap-3 justify-end">
            <button
              onClick={cancelDelete}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors font-medium"
            >
              취소
            </button>
            <button
              onClick={confirmDelete}
              className="px-4 py-2 text-white bg-red-500 rounded-lg hover:bg-red-600 transition-colors font-medium"
            >
              삭제
            </button>
          </div>
        </div>
      </div>
      )}
    </>
  );
}

export default ChatHistorySidebar;