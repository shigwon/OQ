import React, { useState, useRef, useEffect } from 'react';
import useAuthStore from '../stores/authStore';
import ClothingRecommendationModal from '../components/ChatPage/ClothingRecommendationModal';
import api from '../utils/api';

interface ChatMessage {
  id: string;
  message: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  flag?: number; // 0: 추가 질문, 1: 최종 추천
}

interface RecommendationResponse {
  success: boolean;
  message: string;
  data?: any;
}

interface ClothingItem {
  category: string;
  item: string;
  color: string;
  material: string;
}

interface ClothingRecommendation {
  title: string;
  description: string;
  items: ClothingItem[];
  styling_tips: string;
  tpo_reason?: string;
}

function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [recommendations, setRecommendations] = useState<ClothingRecommendation[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuthStore();
  
  // const [selectedTopFile, setSelectedTopFile] = useState<File | null>(null);
  // const [selectedBottomFile, setSelectedBottomFile] = useState<File | null>(null);

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  // 페이지 로드 시 채팅 세션 생성
  useEffect(() => {
    const createChatSession = async () => {
      if (!user) return;

      try {
        const response = await api.post('/api/chat-sessions');
        if (response.data && response.data.chatSessionId) {
          setSessionId(response.data.chatSessionId);
          console.log('채팅 세션 생성 완료:', response.data.chatSessionId);
        } else {
          console.error('채팅 세션 ID를 받지 못했습니다:', response.data);
        }
      } catch (error) {
        console.error('채팅 세션 생성 실패:', error);
        // 채팅 세션 생성 실패 시 사용자에게 알림
        alert('채팅 세션을 생성할 수 없습니다. 페이지를 새로고침해주세요.');
      }
    };

    createChatSession();
  }, [user]);

  const extractRecommendationsFromMessage = (message: string): ClothingRecommendation[] | null => {
    try {
      // ✅ 불필요한 태그와 구분선 제거
      let cleanMessage = message
        .replace(/<\/?strong>/g, '')  // <strong> 태그 제거
        .replace(/---/g, '')          // --- 구분선 제거
        .trim();

      const sections = cleanMessage.split(/(?=\d+\.\s+)/g).map(s => s.trim()).filter(Boolean);
      if (sections.length === 0) return null;

      const recommendations: ClothingRecommendation[] = [];

      sections.forEach((section, idx) => {
        const titleMatch = section.match(/^\d+\.\s+([^\n]+)/);
        const title = titleMatch ? titleMatch[1].trim() : `추천 ${idx + 1}`;

        const lines = section.split("\n").map(l => l.trim()).filter(Boolean);
        const description = lines.length > 1 ? lines[1] : "";

        const items: ClothingItem[] = [];
        const itemMatches = [...section.matchAll(/-\s*([^:]+):\s*([^(]+)\(([^,]+),\s*([^)]+)\)/g)];
        for (const match of itemMatches) {
          items.push({
            category: match[1].trim(),
            item: match[2].trim(),
            color: match[3].trim(),
            material: match[4].trim(),
          });
        }

        const stylingTipsMatch = section.match(/스타일링 팁[:\s]*([\s\S]*?)(?=TPO|$)/);
        const styling_tips = stylingTipsMatch ? stylingTipsMatch[1].trim() : "";

        const tpoReasonMatch = section.match(/TPO 적합성[:\s]*([\s\S]*)/);
        const tpo_reason = tpoReasonMatch ? tpoReasonMatch[1].trim() : "";

        if (items.length > 0) {
          recommendations.push({ title, description, items, styling_tips, tpo_reason });
        }
      });

      return recommendations.length > 0 ? recommendations : null;
    } catch (error) {
      console.error("추천 파싱 실패:", error);
      return null;
    }
  };

  const processMessageForDisplay = (message: string): string => {
    return message
      // 1. 먼저 완전한 ** 패턴들을 임시로 마킹
      .replace(/\*\*([^*\n]+)\*\*/g, '||BOLD_START||$1||BOLD_END||')
      // 2. 남은 고립된 ** 모두 제거
      .replace(/\*\*/g, '')
      // 3. 특정 패턴들 추가 볼드 처리
      .replace(/(사용자 선호도|구성 아이템|스타일링 팁|TPO 적합성|피드백 안내):/g, '<strong>$1:</strong>')
      .replace(/(TPO 기반 맞춤 추천|추천 코디)/g, '<strong>$1</strong>')
      // 4. 임시 마킹을 실제 HTML로 변환
      .replace(/\|\|BOLD_START\|\|(.*?)\|\|BOLD_END\|\|/g, '<strong>$1</strong>');
  };

  const isClothingRecommendation = (message: string): boolean => {
    const recommendationKeywords = [
      '추천 코디',
      'TPO 기반 맞춤 추천',
      '구성 아이템',
      '스타일링 팁',
      '피드백 반영 맞춤 추천',
      '옷을 추천해드리겠습니다',
      '추천해드리겠습니다'
    ];

    return recommendationKeywords.some(keyword => message.includes(keyword));
  };

  const handleRecommendationClick = (message: string) => {
    console.log('옷 추천 버튼 클릭됨');
    console.log('메시지 내용:', message);

    const extracted = extractRecommendationsFromMessage(message);
    console.log('추출된 추천 정보:', extracted);

    if (extracted) {
      setRecommendations(extracted);
      setIsModalOpen(true);
      console.log('모달 열기 시도');
    } else {
      console.log('추천 정보 추출 실패, 테스트 데이터로 모달 열기');
      // 테스트 데이터로 모달 열기
      const testRecommendations: ClothingRecommendation[] = [
        {
          title: "테스트 추천 1",
          description: "첫 번째 추천",
          items: [
            { category: "상의", item: "화이트 셔츠", color: "화이트", material: "면" },
            { category: "하의", item: "네이비 슬랙스", color: "네이비", material: "울" }
          ],
          styling_tips: "깔끔하고 단정한 스타일",
          tpo_reason: "비즈니스 상황에 적합"
        },
        {
          title: "테스트 추천 2",
          description: "두 번째 추천",
          items: [
            { category: "상의", item: "블랙 후드티", color: "블랙", material: "먄" },
            { category: "하의", item: "네이비 진", color: "네이비", material: "진" }
          ],
          styling_tips: "겨울에 따뜻하고 세련됨",
          tpo_reason: "격식 있는 자리"
        },
        {
          title: "테스트 추천 3",
          description: "세 번째 추천",
          items: [
            { category: "상의", item: "니트", color: "그레이", material: "울" },
            { category: "하의", item: "청바지", color: "블루", material: "데님" }
          ],
          styling_tips: "캐주얼하고 편안함",
          tpo_reason: "주말 나들이"
        }
      ];
      setRecommendations(testRecommendations);
      setIsModalOpen(true);
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;
    if (!user?.name) {
      alert('로그인이 필요합니다.');
      return;
    }
    if (!sessionId) {
      alert('채팅 세션이 아직 생성되지 않았습니다. 잠시 후 다시 시도해주세요.');
      return;
    }

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      message: inputMessage,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = inputMessage;
    setInputMessage('');
    setIsLoading(true);

    // AI 메시지 플레이스홀더 추가
    const aiMessageId = (Date.now() + 1).toString();
    const aiMessage: ChatMessage = {
      id: aiMessageId,
      message: '<div class="flex items-center gap-1"><div class="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div><div class="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style="animation-delay: 0.3s"></div><div class="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style="animation-delay: 0.6s"></div><span class="ml-2 text-sm">생각중...</span></div>',
      sender: 'ai',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, aiMessage]);

    try {
      // fetch를 사용한 SSE 스트리밍 API 호출 (토큰은 localStorage에서 직접 가져옴)
      const token = localStorage.getItem('accessToken');
      console.log('토큰 확인:', token ? '토큰 존재' : '토큰 없음');

      if (!token) {
        throw new Error('인증 토큰이 없습니다.');
      }

      const response = await fetch(`${BASE_URL}/api/ai/request/stream`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          'Accept': 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
        body: JSON.stringify({
          userId: user.userId,
          sessionId: sessionId,
          message: currentInput,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      console.log('스트리밍 응답 시작');

      // ReadableStream 처리
      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('Response body reader를 가져올 수 없습니다.');
      }

      const decoder = new TextDecoder();
      let buffer = '';
      let currentMessage = '';
      let currentEventType = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          console.log('SSE 스트림 완료');
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        console.log('받은 청크:', JSON.stringify(chunk));
        buffer += chunk;
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        console.log('파싱된 라인들:', lines);

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            currentEventType = line.slice(7).trim();
            console.log('SSE 이벤트 타입 설정:', currentEventType);
            continue;
          }

          if (line.startsWith('data: ') || line.startsWith('data:')) {
            try {
              // 'data: ' 또는 'data:' 이후의 JSON 데이터 추출
              const jsonString = line.startsWith('data: ') ? line.slice(6) : line.slice(5);
              console.log('파싱할 JSON:', jsonString);

              if (jsonString.trim() === '') {
                continue; // 빈 데이터 건너뛰기
              }

              const data = JSON.parse(jsonString);
              console.log('SSE 데이터 받음:', data, '현재 이벤트 타입:', currentEventType);

              if (data.error) {
                throw new Error(data.error);
              }

              // message 이벤트: 스트리밍 텍스트
              if (currentEventType === 'message' && data.content && !data.done) {
                currentMessage += data.content;
                console.log('현재 메시지 업데이트:', currentMessage.slice(-50));

                // 실시간으로 메시지 업데이트
                setMessages(prev =>
                  prev.map(msg =>
                    msg.id === aiMessageId
                      ? { ...msg, message: processMessageForDisplay(currentMessage) }
                      : msg
                  )
                );
              }
              // complete 이벤트: 스트리밍 완료 및 최종 데이터
              else if (currentEventType === 'complete') {
                console.log('Complete 이벤트 처리:', data);
                let finalMessage = '';

                if (data.fullResponse) {
                  finalMessage = processMessageForDisplay(data.fullResponse);
                } else if (currentMessage) {
                  finalMessage = processMessageForDisplay(currentMessage);
                } else {
                  finalMessage = '응답을 받을 수 없습니다.';
                }

                setMessages(prev =>
                  prev.map(msg =>
                    msg.id === aiMessageId
                      ? { ...msg, message: finalMessage }
                      : msg
                  )
                );
                setIsLoading(false);
                console.log('스트리밍 완료');
                return; // while 루프 종료
              }
              // error 이벤트
              else if (currentEventType === 'error') {
                throw new Error(data.error || data.detail || '알 수 없는 오류');
              }
              // 이벤트 타입이 없는 경우도 처리 (혹시 모른 경우)
              else if (!currentEventType && data.content) {
                currentMessage += data.content;
                setMessages(prev =>
                  prev.map(msg =>
                    msg.id === aiMessageId
                      ? { ...msg, message: processMessageForDisplay(currentMessage) }
                      : msg
                  )
                );
              }
              // fullResponse가 있으면 완료 처리
              else if (data.fullResponse) {
                console.log('fullResponse 감지, 스트리밍 완료:', data);
                const finalMessage = processMessageForDisplay(data.fullResponse);
                setMessages(prev =>
                  prev.map(msg =>
                    msg.id === aiMessageId
                      ? { ...msg, message: finalMessage }
                      : msg
                  )
                );
                setIsLoading(false);
                return; // while 루프 종료
              }
            } catch (parseError) {
              console.error('SSE 데이터 파싱 오류:', parseError, '원본 라인:', line);
            }
          }
        }
      }
    } catch (error) {
      console.error('Error sending message:', error);
      // 에러 발생 시 AI 메시지 업데이트
      setMessages(prev =>
        prev.map(msg =>
          msg.id === aiMessageId
            ? { ...msg, message: 'AI 서버에 연결할 수 없습니다. 나중에 다시 시도해주세요.' }
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const toggleSidebar = () => {
    setSidebarExpanded(!sidebarExpanded);
  };

  const clearChat = async () => {
    if (!user?.name) return;

    try {
      await api.delete(`${import.meta.env.VITE_AI_SERVER_URL}/user/${user.name}/history`);
      setMessages([]);
    } catch (error) {
      console.error('대화 초기화 실패:', error);
    }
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
          <div className="flex gap-2">
            <button
              onClick={clearChat}
              className="px-4 py-2 bg-red-500 text-white rounded-md text-sm hover:bg-red-600 transition-colors"
            >
              대화 초기화
            </button>
            <button
              onClick={() => window.history.back()}
              className="px-4 py-2 bg-transparent border border-gray-300 rounded-md text-sm text-gray-700 hover:bg-gray-50 transition-colors"
            >
              뒤로가기
            </button>
          </div>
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
                    <div 
                      className="text-sm leading-relaxed whitespace-pre-wrap m-0"
                      dangerouslySetInnerHTML={{
                        __html: message.message
                          // 고립된 ** 제거 (앞뒤로 공백이나 줄바꿈만 있는 경우)
                          .replace(/^\*\*\s*$/gm, '')
                          .replace(/\s+\*\*\s*$/g, '')
                          .replace(/^\s*\*\*\s+/g, '')
                          // 정상적인 볼드 처리
                          .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                          .replace(/\*(.+?)\*/g, '<em>$1</em>')
                          // 줄바꿈 처리
                          .replace(/\\n/g, '<br />')  // 이스케이프된 \n 처리
                          .replace(/\n/g, '<br />')   // 실제 줄바꿈 처리
                          .replace(/\r\n/g, '<br />')
                          .replace(/\r/g, '<br />')
                          // 연속된 <br /> 정리
                          .replace(/(<br\s?\/?>\s*){2,}/g, '<br />')
                      }}
                    />

                    {message.sender === 'ai' && isClothingRecommendation(message.message) && (
                      <div className="mt-3">
                        <button
                          onClick={() => handleRecommendationClick(message.message)}
                          className="bg-orange-500 hover:bg-orange-600 text-white border-none rounded-lg px-4 py-2 text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-colors"
                        >
                          👗 옷 추천 보기
                        </button>
                      </div>
                    )}

                    <p className="text-xs opacity-70 mt-2 m-0">
                      {message.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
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
              onKeyDown={handleKeyDown}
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

      <ClothingRecommendationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        recommendations={recommendations}
        // top={selectedTopFile}      // 실제 선택된 File 객체
        // bottom={selectedBottomFile} // 선택된 File 없으면 undefined 가능
      />

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

export default ChatPage;