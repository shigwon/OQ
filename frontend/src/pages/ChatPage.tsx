import React, { useState, useRef, useEffect } from 'react';
import useAuthStore from '../stores/authStore';
import ClothingRecommendationModal from '../components/ClothingRecommendationModal';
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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [recommendations, setRecommendations] = useState<ClothingRecommendation[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { user } = useAuthStore();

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
      if (message.includes('추천 코디') || message.includes('구성 아이템')) {
        const recommendations: ClothingRecommendation[] = [];

        // 숫자로 시작하는 섹션들을 찾기
        const numberSections = message.split(/(?=\d+\.\s+[^\n]+)/);

        for (let i = 1; i < numberSections.length; i++) {
          const section = numberSections[i];

          // 제목 추출 (숫자. 제목 형태)
          const titleMatch = section.match(/^\d+\.\s+([^\n]+)/);
          const title = titleMatch ? titleMatch[1].trim() : `추천 ${i}`;

          // 설명 추출 (제목 다음 줄)
          const lines = section.split('\n').filter(line => line.trim());
          const description = lines.length > 1 ? lines[1].trim() : '';

          // 아이템 추출
          const items: ClothingItem[] = [];
          const itemMatches = section.matchAll(/• ([^:]+):\s*([^(]+)\s*\(([^,]+),\s*([^)]+)\)/g);

          for (const match of itemMatches) {
            items.push({
              category: match[1].trim(),
              item: match[2].trim(),
              color: match[3].trim(),
              material: match[4].trim()
            });
          }

          // 스타일링 팁 추출
          const stylingTipsMatch = section.match(/스타일링 팁[:\s]*([^\n*]+)/);
          const styling_tips = stylingTipsMatch ? stylingTipsMatch[1].trim() : '';

          // TPO 적합성 추출
          const tpoReasonMatch = section.match(/TPO 적합성[:\s]*([^\n*]+)/);
          const tpo_reason = tpoReasonMatch ? tpoReasonMatch[1].trim() : '';

          if (items.length > 0) {
            recommendations.push({
              title,
              description,
              items,
              styling_tips,
              tpo_reason
            });
          }
        }

        console.log('파싱된 추천 정보:', recommendations);
        return recommendations.length > 0 ? recommendations : null;
      }
      return null;
    } catch (error) {
      console.error('추천 정보 추출 실패:', error);
      return null;
    }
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
          description: "테스트용 추천입니다",
          items: [
            {
              category: "상의",
              item: "화이트 셔츠",
              color: "화이트",
              material: "면"
            },
            {
              category: "하의",
              item: "네이비 슬랙스",
              color: "네이비",
              material: "울"
            }
          ],
          styling_tips: "깔끔하고 단정한 스타일",
          tpo_reason: "비즈니스 상황에 적합"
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
      message: '생각 중...',
      sender: 'ai',
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, aiMessage]);

    try {
      // Spring Boot를 통해 AI 서버에 요청
      // 스트리밍을 위해 fetch 사용, Authorization 헤더는 localStorage에서 직접 가져옴
      const token = localStorage.getItem('accessToken');
      const response = await fetch('/api/ai/request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: JSON.stringify({
          userId: user.userId,  // 백엔드 DTO에서 필수 필드
          sessionId: sessionId,  // 백엔드에서 요구하는 필드
          message: currentInput,
        }),
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      // 일반 JSON 응답 처리 (SSE 대신)
      const result = await response.json();
      console.log('AI 응답:', result);

      if (result.error) {
        throw new Error(result.error);
      }

      // fullResponse 또는 message에서 텍스트 추출
      let aiResponseText = '';
      if (result.fullResponse) {
        aiResponseText = result.fullResponse;
      } else if (result.recommendationData?.full_response) {
        aiResponseText = result.recommendationData.full_response;
      } else if (result.recommendationData?.raw_response) {
        aiResponseText = result.recommendationData.raw_response;
      } else if (result.message) {
        aiResponseText = result.message;
      } else {
        aiResponseText = 'AI 응답을 받았지만 표시할 내용이 없습니다.';
      }

      // HTML 처리
      const processedMessage = aiResponseText
        // 1. 먼저 완전한 ** 패턴들을 임시로 마킹
        .replace(/\*\*([^*\n]+)\*\*/g, '||BOLD_START||$1||BOLD_END||')

        // 2. 남은 고립된 ** 모두 제거
        .replace(/\*\*/g, '')

        // 3. 특정 패턴들 추가 볼드 처리
        .replace(/(사용자 선호도|구성 아이템|스타일링 팁|TPO 적합성|피드백 안내):/g, '<strong>$1:</strong>')
        .replace(/(TPO 기반 맞춤 추천|추천 코디)/g, '<strong>$1</strong>')

        // 4. 임시 마킹을 실제 HTML로 변환
        .replace(/\|\|BOLD_START\|\|(.*?)\|\|BOLD_END\|\|/g, '<strong>$1</strong>');

      // AI 메시지 업데이트
      setMessages(prev =>
        prev.map(msg =>
          msg.id === aiMessageId
            ? { ...msg, message: processedMessage }
            : msg
        )
      );
      setIsLoading(false);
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

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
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
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#ffffff',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      display: 'flex',
      flexDirection: 'column'
    }}>
      {/* Claude 스타일 헤더 */}
      <header style={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e5e7eb',
        padding: '16px 24px',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{
          maxWidth: '800px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '32px',
              height: '32px',
              backgroundColor: '#ff6b35',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontWeight: 'bold',
              fontSize: '16px'
            }}>
              C
            </div>
            <div>
              <h1 style={{
                fontSize: '18px',
                fontWeight: '600',
                color: '#1f2937',
                margin: 0
              }}>Fashion AI</h1>
              <p style={{
                fontSize: '12px',
                color: '#6b7280',
                margin: 0
              }}>AI 패션 컨설턴트</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={clearChat}
              style={{
                padding: '8px 16px',
                backgroundColor: '#ef4444',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                color: 'white',
                cursor: 'pointer'
              }}
            >
              대화 초기화
            </button>
            <button
              onClick={() => window.history.back()}
              style={{
                padding: '8px 16px',
                backgroundColor: 'transparent',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '14px',
                color: '#374151',
                cursor: 'pointer'
              }}
            >
              뒤로가기
            </button>
          </div>
        </div>
      </header>

      {/* 메인 채팅 영역 */}
      <main style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        maxWidth: '800px',
        margin: '0 auto',
        width: '100%',
        height: 'calc(100vh - 80px)'
      }}>
        {/* 메시지 영역 */}
        <div style={{
          flex: 1,
          padding: '24px',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column'
        }}>
          {messages.length === 0 ? (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              flex: 1,
              textAlign: 'center',
              color: '#6b7280'
            }}>
              <div style={{
                width: '80px',
                height: '80px',
                backgroundColor: '#ff6b35',
                borderRadius: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '24px',
                fontSize: '32px'
              }}>
                👗
              </div>
              <h2 style={{
                fontSize: '20px',
                fontWeight: '600',
                color: '#1f2937',
                marginBottom: '8px'
              }}>안녕하세요! AI 패션 컨설턴트입니다</h2>
              <p style={{
                fontSize: '16px',
                color: '#6b7280',
                marginBottom: '24px',
                lineHeight: '1.5'
              }}>상황에 맞는 완벽한 옷차림을 추천해드릴게요</p>
              <div style={{
                backgroundColor: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '12px',
                padding: '16px',
                maxWidth: '400px'
              }}>
                <p style={{
                  fontSize: '14px',
                  color: '#374151',
                  margin: '0 0 8px 0',
                  fontWeight: '500'
                }}>이렇게 물어보세요:</p>
                <p style={{
                  fontSize: '13px',
                  color: '#6b7280',
                  margin: 0,
                  lineHeight: '1.4'
                }}>"오늘 저녁 강남역에서 데이트할 때 입을 옷 추천해줘"</p>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {messages.map((message) => (
                <div
                  key={message.id}
                  style={{
                    display: 'flex',
                    justifyContent: message.sender === 'user' ? 'flex-end' : 'flex-start',
                    alignItems: 'flex-start',
                    gap: '8px'
                  }}
                >
                  {message.sender === 'ai' && (
                    <div style={{
                      width: '28px',
                      height: '28px',
                      backgroundColor: '#ff6b35',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      flexShrink: 0
                    }}>
                      AI
                    </div>
                  )}
                  <div
                    style={{
                      maxWidth: '70%',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      backgroundColor: message.sender === 'user' ? '#2563eb' : '#f3f4f6',
                      color: message.sender === 'user' ? 'white' : '#1f2937'
                    }}
                  >
                    <div style={{
                      margin: 0,
                      fontSize: '14px',
                      lineHeight: '1.5'
                    }}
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
                      <div style={{ marginTop: '12px' }}>
                        <button
                          onClick={() => handleRecommendationClick(message.message)}
                          style={{
                            backgroundColor: '#ff6b35',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            padding: '8px 16px',
                            fontSize: '12px',
                            fontWeight: '500',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            transition: 'background-color 0.2s'
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.backgroundColor = '#e55a2b';
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.backgroundColor = '#ff6b35';
                          }}
                        >
                          👗 옷 추천 보기
                        </button>
                      </div>
                    )}

                    <p style={{
                      margin: '8px 0 0 0',
                      fontSize: '11px',
                      opacity: 0.7
                    }}>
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
        <div style={{
          padding: '24px',
          borderTop: '1px solid #e5e7eb',
          backgroundColor: '#ffffff'
        }}>
          <div style={{
            display: 'flex',
            gap: '12px',
            alignItems: 'flex-end'
          }}>
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="패션 조언이 필요한 상황을 자세히 설명해주세요..."
              style={{
                flex: 1,
                padding: '12px 16px',
                border: '1px solid #d1d5db',
                borderRadius: '8px',
                fontSize: '14px',
                outline: 'none',
                resize: 'none',
                fontFamily: 'inherit'
              }}
              disabled={isLoading}
            />
            <button
              onClick={sendMessage}
              disabled={isLoading || !inputMessage.trim()}
              style={{
                padding: '12px 20px',
                backgroundColor: inputMessage.trim() ? '#2563eb' : '#d1d5db',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: '500',
                cursor: inputMessage.trim() ? 'pointer' : 'not-allowed',
                transition: 'background-color 0.2s'
              }}
            >
              전송
            </button>
          </div>
          <p style={{
            margin: '8px 0 0 0',
            fontSize: '12px',
            color: '#6b7280',
            lineHeight: '1.4'
          }}>
            예시: "회사 미팅용 정장 추천해줘", "주말 친구들과 카페 갈 때 입을 편안한 옷", "겨울 데이트룩 추천"
          </p>
        </div>
      </main>

      <ClothingRecommendationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        recommendations={recommendations}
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