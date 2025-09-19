import React, { useState, useRef, useEffect } from 'react';
import useAuthStore from '../stores/authStore';

interface ChatMessage {
  id: string;
  message: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

interface RecommendationResponse {
  success: boolean;
  message: string;
  data?: any;
}

function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuthStore();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;
    if (!user?.name) {
      alert('로그인이 필요합니다.');
      return;
    }

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      message: inputMessage,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await fetch('http://localhost:8000/api/recommendation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_name: user.name,
          message: inputMessage,
        }),
      });

      const result: RecommendationResponse = await response.json();

      if (result.success && result.data?.full_response) {
        const aiMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          message: result.data.full_response,
          sender: 'ai',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, aiMessage]);
      } else {
        const errorMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          message: result.message || '추천을 가져오는데 실패했습니다.',
          sender: 'ai',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMessage]);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        message: 'AI 서버에 연결할 수 없습니다. 나중에 다시 시도해주세요.',
        sender: 'ai',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const toggleSidebar = () => {
    setSidebarExpanded(!sidebarExpanded);
  };

  return (
    <div className="min-h-screen bg-white font-sans flex">
      {/* 사이드바 */}
      <div className={` ${sidebarExpanded ? 'w-64' : 'w-16'}  bg-gray-50 border-r border-gray-200 flex flex-col transition-all duration-300 ease-in-out`}>
        {/* 사이드바 토글 버튼 */}
        <div className="pl-2.5 py-4 flex">
          <button
            onClick={toggleSidebar}
            className="w-12 h-8 hover:bg-gray-300 rounded-lg flex items-center justify-center text-gray-600 transition-colors relative group cursor-pointer"
          >
            {sidebarExpanded ? (
              <>
                {/* 기본 사이드바 아이콘 */}
                <img 
                  src="/src/assets/sidebar.png" 
                  alt="sidebar" 
                  className="w-5 h-5 opacity-100 group-hover:opacity-0 transition-opacity duration-200"
                />
                {/* Hover 시 나타나는 화살표 아이콘 */}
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

        {/* 새 채팅 버튼 */}
        <div className="pl-2.5 pr-2.5">
          <div className={`flex items-center cursor-pointer ${sidebarExpanded ? 'gap-3 p-3 hover:bg-gray-200 rounded-lg transition-colors' : 'justify-center'}`}>
            <button className="w-10 h-10 bg-stone-700 rounded-full flex items-center justify-center hover:bg-stone-600 transition-all duration-300 hover:scale-105">
              <svg className="w-4 h-6 transition-transform duration-300 hover:scale-110 hover:-rotate-12" fill="none" stroke="white" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 2v20m10-10H2" />
              </svg>
            </button>
            {sidebarExpanded && (
              <span className="text-stone-700 font-medium">새 채팅</span>
            )}
          </div>
        </div>

        {/* 사이드바 메뉴 아이템들 */}
        <div className="flex-1 pl-2.5 pr-2.5 space-y-2 flex flex-col items-center">
          <button className={`w-full flex items-center ${sidebarExpanded ? 'gap-3' : 'justify-center'} p-3 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer`}>
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            {sidebarExpanded && <span>채팅 기록</span>}
          </button>
          <button className={`w-full flex items-center ${sidebarExpanded ? 'gap-3' : 'justify-center'} p-3 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer`}>
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
            </svg>
            {sidebarExpanded && <span>폴더</span>}
          </button>
          <button className={`w-full flex items-center ${sidebarExpanded ? 'gap-3' : 'justify-center'} p-3 text-gray-600 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer`}>
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            {sidebarExpanded && <span>빠른 액세스</span>}
          </button>
        </div>

        {/* 하단 프로필 */}
        <div className="p-4 ">
          <div className={`flex items-center ${sidebarExpanded ? 'gap-3' : 'justify-center'} p-2 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer`}>
            <div className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {user?.name?.charAt(0) || '지'}
            </div>
            {sidebarExpanded && (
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

      {/* 메인 컨텐츠 영역 */}
      <div className="flex-1 flex flex-col">
        {/* 헤더 */}
        <header className="bg-white border-b border-gray-200 px-6 py-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              
            <div>
                <h1 className="text-lg font-semibold text-gray-900">Fashion AI</h1>
                <p className="text-xs text-gray-500">AI 패션 컨설턴트</p>
            </div>
          </div>
          <button
            onClick={() => window.history.back()}
              className="px-4 py-2 bg-transparent border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 transition-colors"
          >
            뒤로가기
          </button>
        </div>
      </header>

      {/* 메인 채팅 영역 */}
        <main className="flex-1 flex flex-col max-w-4xl mx-auto w-full">
        {/* 메시지 영역 */}
          <div className="flex-1 p-6 overflow-y-auto flex flex-col">
          {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center flex-1 text-center text-gray-500">
                
                <h2 className="text-xl font-semibold text-gray-900 mb-2">
                  안녕하세요! AI 패션 컨설턴트입니다
                </h2>
                <p className="text-base text-gray-600 mb-6 leading-relaxed">
                  상황에 맞는 완벽한 옷차림을 추천해드릴게요
                </p>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 max-w-md">
                  <p className="text-sm text-gray-700 font-medium mb-2">
                    이렇게 물어보세요:
                  </p>
                  <p className="text-sm text-gray-600 leading-relaxed">
                    "오늘 저녁 강남역에서 데이트할 때 입을 옷 추천해줘"
                  </p>
              </div>
            </div>
          ) : (
              <div className="flex flex-col gap-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                    className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} items-start gap-2`}
                >
                  {message.sender === 'ai' && (
                      <div className="w-7 h-7 bg-orange-500 rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      AI
                    </div>
                  )}
                  <div
                      className={`max-w-3xl px-4 py-3 rounded-2xl ${
                        message.sender === 'user' 
                          ? 'bg-blue-600 text-white' 
                          : 'bg-gray-100 text-gray-900'
                      }`}
                    >
                      <p className="text-sm leading-relaxed whitespace-pre-wrap m-0">
                      {message.message}
                    </p>
                      <p className="text-xs opacity-70 mt-2 m-0">
                      {message.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
              {isLoading && (
                  <div className="flex justify-start items-start gap-2">
                    <div className="w-7 h-7 bg-orange-500 rounded-lg flex items-center justify-center text-white text-xs font-bold">
                    AI
                  </div>
                    <div className="px-4 py-3 rounded-2xl bg-gray-100 text-gray-600">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.3s' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.6s' }}></div>
                        <span className="ml-2 text-sm">생각중...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* 입력 영역 */}
          <div className="p-6 border-t border-gray-200 bg-white">
            <div className="flex gap-3 items-end">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="패션 조언이 필요한 상황을 자세히 설명해주세요..."
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-sm outline-none resize-none font-sans disabled:bg-gray-100 disabled:cursor-not-allowed"
              disabled={isLoading}
            />
            <button
              onClick={sendMessage}
              disabled={isLoading || !inputMessage.trim()}
                className={`px-5 py-3 rounded-lg text-sm font-medium transition-colors ${
                  inputMessage.trim() 
                    ? 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer' 
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
            >
              전송
            </button>
          </div>
            <p className="mt-2 text-xs text-gray-500 leading-relaxed">
            예시: "회사 미팅용 정장 추천해줘", "주말 친구들과 카페 갈 때 입을 편안한 옷", "겨울 데이트룩 추천"
          </p>
        </div>
      </main>
      </div>
    </div>
  );
}

export default ChatPage;