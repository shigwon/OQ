import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import ClothingRecommendationModal from '../components/ChatPage/ClothingRecommendationModal';
import ChatHistorySidebar from '../components/ChatPage/ChatHistorySidebar';
import api from '../utils/api';
import OQLogo2 from '../assets/logos/OQ_Logo_2.png';

interface ChatMessage {
  id: string;
  message: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  flag?: number; // 0: 추가 질문, 1: 최종 추천
  isRecommendation?: boolean;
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
  imageBase64?: string;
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
  const [isWaitingForChat, setIsWaitingForChat] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // const [selectedTopFile, setSelectedTopFile] = useState<File | null>(null);
  // const [selectedBottomFile, setSelectedBottomFile] = useState<File | null>(null);

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const inputRef = useRef<HTMLInputElement>(null);

  const { user, isInitialized } = useAuthStore();
  const navigate = useNavigate();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages]);

  // 사용자 인증 상태 확인
  useEffect(() => {
    if (isInitialized && !user) {
      navigate('/login');
    }
  }, [user, isInitialized, navigate]);

  // 페이지 로드 시 마지막 채팅 세션 조회
  useEffect(() => {
    const loadLastChatSession = async () => {
      if (!user) return;

      try {
        // 기존 채팅 세션 목록을 가져옴
        const sessionsResponse = await api.get('/api/chat-sessions');
        const sessions = sessionsResponse.data || [];

        if (Array.isArray(sessions) && sessions.length > 0) {
          // 가장 최근 세션 선택 (updatedAt 기준)
          const latestSession = sessions.reduce((latest: any, current: any) => {
            return new Date(current.updatedAt) > new Date(latest.updatedAt) ? current : latest;
          });

          setSessionId(latestSession.chatSessionId);

          // 해당 세션의 메시지 로드
          try {
            const messagesResponse = await api.get(`/api/chat/session/${latestSession.chatSessionId}/messages`);
            if (messagesResponse.data && messagesResponse.data.length > 0) {
              const formattedMessages = messagesResponse.data.map((msg: any) => {
                const sender = msg.senderType === 'User' ? 'user' : 'ai';
                const rawMessage = msg.messageContent || msg.message || msg.content || '';
                return {
                  id: msg.chatMessageId?.toString() || msg.id || Date.now().toString(),
                  message: sender === 'ai' ? processMessageForDisplay(rawMessage) : rawMessage,
                  sender,
                  timestamp: new Date(msg.createdAt || msg.timestamp),
                  isRecommendation: msg.isRecommendation || false,
                };
              });
              setMessages(formattedMessages);
              setIsWaitingForChat(false); // 메시지가 있으면 대화 시작된 상태
            } else {
              setIsWaitingForChat(true); // 메시지가 없으면 대기 상태
            }
          } catch (messageError) {
            console.error('메시지 로드 실패:', messageError);
            setIsWaitingForChat(true);
          }
        } else {
          // 기존 세션이 없으면 대기 상태
          setIsWaitingForChat(true);
        }
      } catch (error) {
        console.error('채팅 세션 로드 실패:', error);
        setIsWaitingForChat(true);
      }
    };

    loadLastChatSession();
  }, [user]);

  const handleSelectSession = async (selectedSessionId: number) => {
    setSessionId(selectedSessionId);
    setMessages([]);

    try {
      const response = await api.get(`/api/chat/session/${selectedSessionId}/messages`);
      if (response.data && response.data.length > 0) {
        const formattedMessages = response.data.map((msg: any) => {
          const sender = msg.senderType === 'User' ? 'user' : 'ai';
          const rawMessage = msg.messageContent || msg.message || msg.content || '';
          return {
            id: msg.chatMessageId?.toString() || msg.id || Date.now().toString(),
            message: sender === 'ai' ? processMessageForDisplay(rawMessage) : rawMessage,
            sender,
            timestamp: new Date(msg.createdAt || msg.timestamp),
            isRecommendation: msg.isRecommendation || false,
          };
        });
        setMessages(formattedMessages);
        setIsWaitingForChat(false);
      } else {
        setIsWaitingForChat(true);
      }
    } catch (error) {
      console.error('채팅 메시지 로드 실패:', error);
      setIsWaitingForChat(true);
    }
  };

  const handleNewChat = async () => {
    if (!user) return;

    // 새 채팅은 단순히 대기 상태로 돌아가기
    setSessionId(null);
    setMessages([]);
    setIsWaitingForChat(true);
  };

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
      .replace(/\|\|BOLD_START\|\|(.*?)\|\|BOLD_END\|\|/g, '<strong>$1</strong>')
      // 5. 줄바꿈 처리 개선
      .replace(/\\n/g, '<br>')     // 이스케이프된 \n 처리
      .replace(/\r\n/g, '<br>')    // Windows 줄바꿈
      .replace(/\n/g, '<br>')      // Unix 줄바꿈
      .replace(/\r/g, '<br>')      // Mac 줄바꿈
      // 6. 연속된 <br> 정리 및 섹션 구분
      .replace(/(<br\s*\/?>\s*){3,}/g, '<br><br>')  // 3개 이상 → 2개로
      .replace(/(<br\s*\/?>\s*){2}/g, '<br><br>');  // 일관된 형태로 정규화
  };

  const isClothingRecommendation = (message: string): boolean => {
    const mustIncludeKeywords = [
      '추천 코디',
      'TPO 기반 맞춤 추천',
      '피드백 반영 맞춤 추천'
    ];

    const mustIncludeStructure = [
      '구성 아이템',
      '스타일링 팁'
    ];

    const hasMustInclude = mustIncludeKeywords.some(keyword => message.includes(keyword));
    const hasStructure = mustIncludeStructure.filter(keyword => message.includes(keyword)).length >= 2;

    return hasMustInclude || hasStructure;
  };

  const handleRecommendationClick = async (message: string, messageId?: string) => {
    console.log('handleRecommendationClick 호출:', { messageId, messageIdLength: messageId?.length });

    try {
      if (messageId && messageId.length < 13) {
        console.log('추천 데이터 요청 시작:', messageId);
        const response = await api.get(`/api/chat/messages/${messageId}/recommendations`);
        console.log('백엔드 응답:', response.data);

        if (response.data?.recommendations && response.data.recommendations.length > 0) {
          const backendRecommendations = response.data.recommendations.map((rec: any, index: number) => {
            const items = rec.items || [];
            const topItem = items.find((item: any) => item.clothingType === "상의");
            const bottomItem = items.find((item: any) => item.clothingType === "하의");

            console.log('추천 세트:', rec.setNumber, 'topItem:', topItem, 'bottomItem:', bottomItem);

            return {
              title: `추천 ${rec.setNumber || index + 1}`,
              description: `세트 ${rec.setNumber || index + 1}`,
              items: [
                topItem && {
                  category: "상의",
                  item: topItem.filename || "상의",
                  color: "",
                  material: "",
                  imageBase64: topItem.imageBase64
                },
                bottomItem && {
                  category: "하의",
                  item: bottomItem.filename || "하의",
                  color: "",
                  material: "",
                  imageBase64: bottomItem.imageBase64
                }
              ].filter(Boolean),
              styling_tips: "",
              tpo_reason: ""
            };
          });

          console.log('변환된 추천 데이터:', backendRecommendations);
          setRecommendations(backendRecommendations);
          setIsModalOpen(true);
          return;
        } else {
          console.warn('백엔드에서 추천 데이터가 없음');
          alert('추천 데이터가 없습니다.');
          return;
        }
      }

      console.warn('유효하지 않은 메시지 ID:', messageId, '(길이:', messageId?.length, ')');
      console.warn('현재 messages 상태:', messages);
      console.warn('각 메시지 ID:', messages.map(m => ({ id: m.id, sender: m.sender, isRecommendation: m.isRecommendation })));
      alert('추천 데이터를 불러올 수 없습니다. 메시지 ID가 유효하지 않습니다.');
    } catch (error) {
      console.error('추천 데이터 로드 실패:', error);
      alert('추천 데이터를 불러오는 중 오류가 발생했습니다.');
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;
    if (!user?.nickName) {
      navigate('/login');
      return;
    }

    // 첫 메시지인 경우 세션 생성
    let currentSessionId = sessionId;
    if (!currentSessionId) {
      try {
        const response = await api.post('/api/chat-sessions');
        if (response.data && response.data.chatSessionId) {
          currentSessionId = response.data.chatSessionId;
          setSessionId(currentSessionId);
          setIsWaitingForChat(false);

          // 사이드바 새로고침을 위해 이벤트 발생
          window.dispatchEvent(new CustomEvent('newChatCreated'));
        } else {
          alert('채팅 세션을 생성할 수 없습니다.');
          return;
        }
      } catch (error) {
        console.error('새 채팅 세션 생성 실패:', error);
        alert('채팅 세션을 생성할 수 없습니다.');
        return;
      }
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
          sessionId: currentSessionId,
          message: currentInput,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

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
          console.log('SSE 스트림 종료');
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        console.log('청크 수신, 라인 수:', lines.length);

        for (const line of lines) {
          if (line.startsWith('event:')) {
            currentEventType = line.slice(6).trim();
            console.log('이벤트 타입 변경:', currentEventType);
            continue;
          }

          if (line.startsWith('data:')) {
            try {
              // 'data: ' 또는 'data:' 이후의 JSON 데이터 추출
              const jsonString = line.startsWith('data: ') ? line.slice(6) : line.slice(5);

              if (jsonString.trim() === '') {
                continue; // 빈 데이터 건너뛰기
              }

              const data = JSON.parse(jsonString);
              console.log('SSE 데이터 수신:', { eventType: currentEventType, data });

              if (data.error) {
                throw new Error(data.error);
              }

              // message 이벤트: 스트리밍 텍스트
              if (currentEventType === 'message' && data.content && !data.done) {
                currentMessage += data.content;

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
                const finalMessage = processMessageForDisplay(currentMessage);
                const realMessageId = data.chatMessageId?.toString() || aiMessageId;
                const isRecommendation = Boolean(data.isRecommendation);

                console.log('Complete 이벤트 수신:', {
                  realMessageId,
                  isRecommendation,
                  messageLength: currentMessage.length
                });

                setMessages(prev =>
                  prev.map(msg =>
                    msg.id === aiMessageId
                      ? {
                          ...msg,
                          id: realMessageId,
                          message: finalMessage,
                          isRecommendation: isRecommendation
                        }
                      : msg
                  )
                );
                setIsLoading(false);
                setTimeout(() => {
                  inputRef.current?.focus();
                }, 100);
                return;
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
                const finalMessage = processMessageForDisplay(data.fullResponse);
                setMessages(prev =>
                  prev.map(msg =>
                    msg.id === aiMessageId
                      ? { ...msg, message: finalMessage }
                      : msg
                  )
                );
                setIsLoading(false);
                // AI 답장 완료 시 입력 필드로 포커스 이동
                setTimeout(() => {
                  inputRef.current?.focus();
                }, 100);
                return; // while 루프 종료
              }
            } catch (parseError) {
              console.error('SSE 데이터 파싱 오류:', parseError);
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
      // AI 답장 완료 또는 에러 발생 시 입력 필드로 포커스 이동
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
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

  // 초기화가 완료되지 않았으면 로딩 표시
  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-white font-sans flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-screen font-sans flex overflow-hidden"
      style={{
        backgroundImage: 'url(/src/assets/background/gradation.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <ChatHistorySidebar
        isExpanded={sidebarExpanded}
        onToggle={toggleSidebar}
        currentSessionId={sessionId}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
      />

      {/* 메인 컨텐츠 영역 */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* 헤더 */}
        <header className="bg-white border-b border-indigo-200 px-6 py-4 shadow-sm flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div>
                <h1 className="text-lg font-semibold text-gray-900">Fashion AI</h1>
                <p className="text-xs text-gray-500">AI 패션 컨설턴트</p>
              </div>
            </div>
            <div className="flex gap-2">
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
        <main className="flex-1 flex flex-col w-full overflow-hidden">
          {isWaitingForChat ? (
            /* 대화 대기 화면 - GPT 스타일 중앙 정렬 */
            <div className="flex-1 flex flex-col items-center justify-center px-6">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-semibold text-gray-900 mb-4">
                  안녕하세요! AI 패션 컨설턴트입니다
                </h2>
                <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                  상황에 맞는 완벽한 옷차림을 추천해드릴게요
                </p>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 max-w-lg mx-auto">
                  <p className="text-base text-gray-700 font-medium mb-3">
                    이렇게 물어보세요:
                  </p>
                  <p className="text-base text-gray-600 leading-relaxed">
                    "오늘 저녁 강남역에서 데이트할 때 입을 옷 추천해줘"
                  </p>
                </div>
              </div>

              {/* 중앙 정렬된 입력 영역 */}
              <div className="w-full max-w-3xl">
                <div className="flex gap-3 items-end mb-4">
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="패션 조언이 필요한 상황을 자세히 설명해주세요..."
                    className="flex-1 px-6 py-4 bg-white border border-gray-300 rounded-xl text-base outline-none font-sans disabled:bg-gray-100 disabled:cursor-not-allowed focus:border-blue-500 focus:shadow-lg transition-all"
                    disabled={isLoading}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={isLoading || !inputMessage.trim()}
                    className={`px-6 py-4 rounded-xl text-base font-medium transition-colors ${
                      inputMessage.trim()
                        ? 'bg-blue-600 text-white hover:bg-blue-700 cursor-pointer'
                        : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {isLoading ? '전송 중...' : '전송'}
                  </button>
                </div>
                <p className="text-sm text-gray-500 text-center leading-relaxed">
                  예시: "회사 미팅용 정장 추천해줘", "주말 친구들과 카페 갈 때 입을 편안한 옷", "겨울 데이트룩 추천"
                </p>
              </div>
            </div>
          ) : (
            /* 채팅 진행 중 화면 */
            <div className="flex-1 flex flex-col overflow-hidden relative">
              <div className="flex-1 overflow-y-auto">
                <div className="max-w-4xl mx-auto w-full pt-6 pb-32 flex-1 flex flex-col">
                  <div className="flex flex-col gap-4 px-6 flex-1">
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
                              __html: (message.message || '')
                                .replace(/\\n/g, '<br />')
                                .replace(/\n/g, '<br />')
                                .replace(/\r\n/g, '<br />')
                                .replace(/\r/g, '<br />')
                                .replace(/(<br\s?\/?>\s*){2,}/g, '<br />')
                            }}
                          />

                          {message.sender === 'ai' && (message.isRecommendation || isClothingRecommendation(message.message || '')) && (
                            <div className="mt-3">
                              <button
                                onClick={() => handleRecommendationClick(message.message || '', message.id)}
                                className="bg-orange-500 hover:bg-orange-600 text-white border-none rounded-lg px-4 py-2 text-xs font-medium cursor-pointer flex items-center gap-1.5 transition-colors"
                              >
                                옷 추천 보기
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
                </div>
              </div>

            {/* 입력 영역 - 하단 고정 */}
            <div className="absolute bottom-0 left-0 right-0">
              <div className="max-w-4xl mx-auto w-full px-6 py-4">
              <div className="flex gap-3 items-end mb-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="패션 조언이 필요한 상황을 자세히 설명해주세요..."
                  className="flex-1 px-4 py-3 bg-gray-50 rounded-lg text-sm outline-none resize-none font-sans disabled:bg-gray-200 disabled:cursor-not-allowed border-3 border-white rounded-sm focus:bg-white focus:border-indigo-600 transition-all"
                  disabled={isLoading}
                />
                <button
                  onClick={sendMessage}
                  disabled={isLoading || !inputMessage.trim()}
                  className={`px-5 py-3 rounded-sm text-sm font-medium transition-colors border-0 ${
                    inputMessage.trim()
                      // ? 'bg-gray-600 text-white hover:bg-blue-950 cursor-pointer'
                      ? 'bg-gray-500 border-3 border-white text-gray-50 hover:border-gray-500 cursor-pointer'
                      : 'bg-white border-3 border-white text-gray-500 cursor-not-allowed'
                  }`}
                >
                  전송
                </button>
              </div>
              <p className="text-xs text-gray-400 leading-relaxed px-1">
                예시: "회사 미팅용 정장 추천해줘", "주말 친구들과 카페 갈 때 입을 편안한 옷", "겨울 데이트룩 추천"
              </p>
              </div>
            </div>
            </div>
          )}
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