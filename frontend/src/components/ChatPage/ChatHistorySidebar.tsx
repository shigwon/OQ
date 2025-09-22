import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../stores/authStore';
import api from '../../utils/api';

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
  const { user } = useAuthStore();
  const navigate = useNavigate();

  const fetchChatSessions = async () => {
    if (!user) {
      navigate('/login');
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.get('/api/chat-sessions');
      setChatSessions(response.data || []);
    } catch (error) {
      console.error('채팅 세션 목록 조회 실패:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChatSessions();
  }, [user, navigate]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString('ko-KR', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } else if (diffDays === 1) {
      return '어제';
    } else if (diffDays < 7) {
      return `${diffDays}일 전`;
    } else {
      return date.toLocaleDateString('ko-KR', {
        month: 'short',
        day: 'numeric'
      });
    }
  };

  const getTitleOrDefault = (session: ChatSession) => {
    return session.chatSessionTitle || `채팅 ${formatDate(session.createdAt)}`;
  };

  const handleDeleteSession = async (sessionId: number, e: React.MouseEvent) => {
    e.stopPropagation();

    if (!confirm('채팅 기록을 삭제하시겠습니까?')) {
      return;
    }

    try {
      await api.delete(`/api/chat-sessions/${sessionId}`);
      setChatSessions(prev => prev.filter(session => session.chatSessionId !== sessionId));

      if (currentSessionId === sessionId) {
        onNewChat();
      }
    } catch (error) {
      console.error('채팅 세션 삭제 실패:', error);
      alert('채팅 세션 삭제에 실패했습니다.');
    }
  };

  return (
    <div className={`${isExpanded ? 'w-64' : 'w-16'} bg-gray-50 border-r border-gray-200 flex flex-col transition-all duration-300 ease-in-out`}>
      <div className="pl-2.5 py-4 flex">
        <button
          onClick={onToggle}
          className="w-12 h-8 hover:bg-gray-300 rounded-lg flex items-center justify-center text-gray-600 transition-colors relative group cursor-pointer"
        >
          {isExpanded ? (
            <>
              <img
                src="/src/assets/sidebar.png"
                alt="sidebar"
                className="w-5 h-5 opacity-100 group-hover:opacity-0 transition-opacity duration-200"
              />
              <svg
                className="w-5 h-5 absolute opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </>
          ) : (
            <img
              src="/src/assets/sidebar.png"
              alt="sidebar"
              className="w-5 h-5"
            />
          )}
        </button>
      </div>

      <div className="pl-2.5 pr-2.5">
        <div className={`flex items-center cursor-pointer ${isExpanded ? 'gap-3 p-3 hover:bg-gray-200 rounded-lg transition-colors' : 'justify-center'}`}>
          <button
            onClick={onNewChat}
            className="w-10 h-10 bg-stone-700 rounded-full flex items-center justify-center hover:bg-stone-600 transition-all duration-300 hover:scale-105"
          >
            <svg className="w-4 h-6 transition-transform duration-300 hover:scale-110 hover:-rotate-12" fill="none" stroke="white" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 2v20m10-10H2" />
            </svg>
          </button>
          {isExpanded && (
            <span className="text-stone-700 font-medium">새 채팅</span>
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="flex-1 overflow-hidden flex flex-col">
          <div className="px-2.5 py-2">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
              채팅 기록
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto px-2.5 space-y-1">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-600"></div>
              </div>
            ) : chatSessions.length === 0 ? (
              <div className="text-center py-8 text-gray-500 text-sm">
                아직 채팅 기록이 없습니다
              </div>
            ) : (
              chatSessions.map((session) => (
                <div
                  key={session.chatSessionId}
                  onClick={() => onSelectSession(session.chatSessionId)}
                  className={`group relative flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                    currentSessionId === session.chatSessionId
                      ? 'bg-blue-100 border border-blue-200'
                      : 'hover:bg-gray-200'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                      </svg>
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {getTitleOrDefault(session)}
                      </p>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {formatDate(session.updatedAt)}
                    </p>
                  </div>

                  <button
                    onClick={(e) => handleDeleteSession(session.chatSessionId, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-100 transition-all"
                    title="채팅 삭제"
                  >
                    <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {!isExpanded && (
        <div className="flex-1 pl-2.5 pr-2.5 space-y-2 flex flex-col items-center">
          <button className="w-full flex items-center justify-center p-3 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </button>
        </div>
      )}

      <div className="p-4">
        <div className={`flex items-center ${isExpanded ? 'gap-3' : 'justify-center'} p-2 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer`}>
          <div className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
            {user?.name?.charAt(0) || '지'}
          </div>
          {isExpanded && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">
                {user?.name || '지원'}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {user?.email || 'user@example.com'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ChatHistorySidebar;