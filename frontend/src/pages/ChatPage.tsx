import React, { useState, useRef, useEffect } from 'react';
import type { CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import ClothingRecommendationModal from '../components/ChatPage/ClothingRecommendationModal';
import ChatHistorySidebar from '../components/ChatPage/ChatHistorySidebar';
import api from '../utils/api';
import { fetchOutfitImages } from '../utils/outfitApi';
import OQLogoWhite from '../assets/logos/OQ_Logo_white.png';
import StarLoadingSpinner from '../components/ChatPage/StarLoadingSpinner';

interface OutfitItem {
  category: string;
  color: string;
  material: string;
}

interface OutfitSet {
  'set-index': number;
  top: OutfitItem;
  bottom: OutfitItem;
}

interface ChatMessage {
  id: string;
  message: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  flag?: number; // 0: 추가 질문, 1: 최종 추천
  isRecommendation?: boolean;
  isCompleted?: boolean; // 답변이 완료되었는지 여부
}

interface RecommendationResponse {
  success: boolean;
  message: string;
  data?: {
    recommendations?: Array<{
      title: string;
      description: string;
      items: Array<{
        clothingType: string;
        categoryName: string;
        color: string;
        material: string;
        imageBase64?: string;
      }>;
      styling_tips?: string;
      tpo_reason?: string;
    }>;
  };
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
  const [isImageLoading, setIsImageLoading] = useState(false);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [recommendations, setRecommendations] = useState<ClothingRecommendation[]>([]);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [sessionTitle, setSessionTitle] = useState<string | null>(null);
  const [isWaitingForChat, setIsWaitingForChat] = useState(true);
  const [isMobile, setIsMobile] = useState<boolean>(false);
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

  // isMobile 상태 관리
  useEffect(() => {
    const handleResize = () => {
      if (typeof window !== 'undefined') {
        setIsMobile(window.innerWidth <= 768);
      }
    };

    handleResize(); // 초기 체크
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
          const latestSession = sessions.reduce((latest: { updatedAt: string; chatSessionId: string }, current: { updatedAt: string; chatSessionId: string }) => {
            return new Date(current.updatedAt) > new Date(latest.updatedAt) ? current : latest;
          });

          setSessionId(latestSession.chatSessionId);
          setSessionTitle(latestSession.chatSessionTitle || null);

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
                  flag: msg.flag,
                  isCompleted: true, // 기존 메시지는 모두 완료된 상태
                };
              });
              setMessages(formattedMessages);
              setIsWaitingForChat(false); // 메시지가 있으면 대화 시작된 상태
            } else {
              setIsWaitingForChat(true); // 메시지가 없으면 대기 상태
            }
          } catch (messageError) {
            setIsWaitingForChat(true);
          }
        } else {
          // 기존 세션이 없으면 대기 상태
          setIsWaitingForChat(true);
        }
      } catch (error) {
        setIsWaitingForChat(true);
      }
    };

    loadLastChatSession();
  }, [user]);

  const handleSelectSession = async (selectedSessionId: number) => {
    setSessionId(selectedSessionId);
    setMessages([]);

    try {
      // 세션 정보 가져오기
      const sessionResponse = await api.get(`/api/chat-sessions/${selectedSessionId}`);
      if (sessionResponse.data) {
        setSessionTitle(sessionResponse.data.chatSessionTitle || null);
      }

      // 메시지 가져오기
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
            flag: msg.flag,
            isCompleted: true, // 기존 메시지는 모두 완료된 상태
          };
        });
        setMessages(formattedMessages);
        setIsWaitingForChat(false);
      } else {
        setIsWaitingForChat(true);
      }
    } catch (error) {
      setIsWaitingForChat(true);
    }
  };

  const handleNewChat = async () => {
    if (!user) return;

    // 새 채팅은 단순히 대기 상태로 돌아가기
    setSessionId(null);
    setSessionTitle(null);
    setMessages([]);
    setIsWaitingForChat(true);
  };

  // 단일/복수 추천 모두 대응
  const parseRecommendations = (raw: string): ClothingRecommendation[] => {
    const clean = raw
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/?strong>/gi, "")
      .replace(/---+/g,"")
      .trim();

    const blocks = clean
      .split(/(?=\d+\.\s+)/g)
      .map(s => s.trim())
      .filter(block => block.length > 20 && /구성\s*아이템/.test(block)); 
      // "구성 아이템" 없는 블록은 버림

    return blocks.map((block, idx) => {
      const lines = block.split("\n").map(l => l.trim()).filter(Boolean);
      const title = lines[0]?.replace(/^\d+\.\s*/, '') || `추천 ${idx + 1}`;
      const description = lines[1] || "";

      const items: ClothingItem[] = [];
      const itemSection = block.match(/구성\s*아이템[:：]([\s\S]*?)(스타일링\s*팁|TPO\s*적합성|$)/i);
      if (itemSection?.[1]) {
        const itemLines = itemSection[1].split("\n").map(l => l.trim()).filter(Boolean);
        for (const line of itemLines) {
          const match = line.match(/-\s*([^:]+):\s*([^(]+)(?:\(([^,]+)(?:,\s*([^)]+))?\))?/);
          if (match) {
            items.push({
              category: match[1]?.trim() || "",
              item: match[2]?.trim() || "",
              color: match[3]?.trim() || "",
              material: match[4]?.trim() || "",
            });
          }
        }
      }

      const stylingMatch = block.match(/스타일링\s*팁[:：]([\s\S]*?)(TPO\s*적합성|$)/i);
      const tpoMatch = block.match(/TPO\s*적합성[:：]([\s\S]*)/i);

      return {
        title,
        description,
        items,
        styling_tips: stylingMatch?.[1]?.trim() || "",
        tpo_reason: tpoMatch?.[1]?.trim() || "",
      };
    });
  };

  const processMessageForDisplay = (message: string): string => {
    let processed = message;

    processed = processed
      .replace(/TPO 기반 맞춤 추천[\s\S]*?추천 코디:/gi, '<strong>추천 코디:</strong>')
      .replace(/TPO 분석 결과:[\s\S]*?(?=\d+\.|\n\n|$)/gi, '')
      .replace(/사용자 선호도:[\s\S]*?(?=\d+\.|\n\n|$)/gi, '')
      .replace(/구성 아이템:[\s\S]*?(?=스타일링 팁|TPO 적합성|---|\d+\.|$)/gi, '');

    processed = processed
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong class="text-white">$1</strong>')
      .replace(/\*\*/g, '')
      .replace(/(스타일링 팁|TPO 적합성|피드백 안내):/g, '<strong class="text-white">$1:</strong>')
      .replace(/(추천 코디)/g, '<strong class="text-white">$1</strong>')
      .replace(/\\n/g, '<br>')
      .replace(/\r\n/g, '<br>')
      .replace(/\n/g, '<br>')
      .replace(/\r/g, '<br>')
      .replace(/(<br\s*\/?>\s*){3,}/g, '<br><br>')
      .replace(/(<br\s*\/?>\s*){2}/g, '<br><br>');

    return processed;
  };

  const isClothingRecommendation = (message: string): boolean => {
    // AI 기본 인사 응답 패턴 감지 (절대 추천이 아님)
    const aiGreetingPatterns = [
      '반가워요! 스타일링 전문가가',
      '반가워요! 패션 컨설턴트예요',
      '안녕하세요! 개인 맞춤 스타일리스트입니다',
      '안녕하세요! 패션 코디 전문 매장에 오신 걸 환영해요',
      '스타일링 전문가가 도와드릴게요',
      'TPO에 맞는 완벽한 코디부터',
      '개인 취향 맞춤 스타일까지',
      '뭐든 말씀하시면 최고의 추천',
      '특별한 날 준비하시나요',
      '평소 입을 옷을 찾으세요',
      '언제든 편하게 물어보세요',
      '오늘 어떤 도움이 필요하신가요',
      '오늘 어떤 코디를 도와드릴까요',
      '어떤 상황의 옷차림이든 편하게 말씀해주세요'
    ];

    // AI 기본 인사 응답이면 무조건 false
    const isAiGreeting = aiGreetingPatterns.some(pattern => message.includes(pattern));
    if (isAiGreeting) return false;

    // 실제 옷 추천의 명확한 패턴들
    const definiteRecommendationPatterns = [
      /추천 코디:\s*\n/,
      /\d+\.\s*첫 번째 코디:/,
      /\d+\.\s*두 번째 코디:/,
      /\d+\.\s*세 번째 코디:/,
      /스타일링 팁:\s*\n/,
      /TPO 적합성:\s*\n/,
      /---\s*\n/
    ];

    // 명확한 추천 패턴이 있으면 true
    const hasDefinitePattern = definiteRecommendationPatterns.some(pattern => pattern.test(message));
    if (hasDefinitePattern) return true;

    // 추천 구조 키워드들
    const recommendationKeywords = [
      '추천 코디',
      '스타일링 팁',
      'TPO 적합성',
      '첫 번째 코디',
      '두 번째 코디',
      '세 번째 코디'
    ];

    const keywordCount = recommendationKeywords.filter(keyword => message.includes(keyword)).length;

    // 추천 키워드가 2개 이상이면 true
    return keywordCount >= 2;
  };

  const handleRecommendationClick = async (message: string, messageId?: string) => {
    try {
      if (messageId && !isNaN(Number(messageId))) {
        const response = await api.get(`/api/chat/messages/${messageId}/recommendations`);

        if (response.data?.recommendations && response.data.recommendations.length > 0) {
          const backendRecommendations = response.data.recommendations;

          // DB에서 가져온 데이터를 모달 형식으로 변환 (이미지 포함)
          const finalRecommendations = backendRecommendations.map((rec: any, index: number) => {
            const items = rec.items || [];
            const topItem = items.find((item: any) => item.clothingType === "상의");
            const bottomItem = items.find((item: any) => item.clothingType === "하의");

            return {
              title: rec.title || `추천 ${rec.setNumber || index + 1}`,
              description: rec.description || `세트 ${rec.setNumber || index + 1}`,
              items: [
                topItem && {
                  category: "상의",
                  item: topItem.filename || "상의",
                  color: "",
                  material: "",
                  imageBase64: topItem.imageBase64 // DB에 저장된 실제 이미지 사용
                },
                bottomItem && {
                  category: "하의",
                  item: bottomItem.filename || "하의",
                  color: "",
                  material: "",
                  imageBase64: bottomItem.imageBase64 // DB에 저장된 실제 이미지 사용
                }
              ].filter(Boolean),
              styling_tips: rec.stylingTips || "",
              tpo_reason: rec.tpoReason || ""
            };
          });

          setRecommendations(finalRecommendations);
          setIsModalOpen(true);
          return;
        } else {
          alert('추천 데이터가 없습니다.');
          return;
        }
      }

      alert('추천 데이터를 불러올 수 없습니다. 메시지 ID가 유효하지 않습니다.');
    } catch (error) {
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
          setSessionTitle(response.data.chatSessionTitle || null);
          setIsWaitingForChat(false);

          // 첫 메시지 후 제목 자동 생성 시도
          if (!response.data.chatSessionTitle) {
            setTimeout(async () => {
              try {
                const titleResponse = await api.post(`/api/chat-sessions/${currentSessionId}/auto-title`);
                if (titleResponse.data && titleResponse.data.chatSessionTitle) {
                  setSessionTitle(titleResponse.data.chatSessionTitle);
                  // 사이드바 갱신 이벤트 발생
                  window.dispatchEvent(new Event('newChatCreated'));
                }
              } catch (error) {
              }
            }, 2000); // 2초 후 제목 생성 시도 (첫 메시지 전송 후)
          }

          // 사이드바 새로고침을 위해 이벤트 발생
          window.dispatchEvent(new CustomEvent('newChatCreated'));
        } else {
          alert('채팅 세션을 생성할 수 없습니다.');
          return;
        }
      } catch (error) {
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
      message: 'LOADING_STARS_ANIMATION',
      sender: 'ai',
      timestamp: new Date(),
      isCompleted: false, // 답변 진행 중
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
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('event:')) {
            currentEventType = line.slice(6).trim();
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
                let finalMessage = data.fullResponse || currentMessage || '응답을 받을 수 없습니다.';
                const realChatMessageId = data.chatMessageId;
                const isRecommendation = data.isRecommendation;
                const flag = data.flag;


                // 메시지 업데이트 (실제 chatMessageId로 교체)
                setMessages(prev =>
                  prev.map(msg =>
                    msg.id === aiMessageId
                      ? {
                          ...msg,
                          id: realChatMessageId ? realChatMessageId.toString() : msg.id,
                          message: processMessageForDisplay(finalMessage),
                          isRecommendation: isRecommendation,
                          flag: flag,
                          isCompleted: true // 답변 완료
                        }
                      : msg
                  )
                );

                // AI 답변 완료 후 옷 추천인 경우 즉시 이미지 로딩 상태로 설정
                if (isRecommendation && isClothingRecommendation(finalMessage) && realChatMessageId) {
                  // 즉시 이미지 로딩 상태로 설정
                  setIsImageLoading(true);

                  // 비동기로 이미지 가져오기 (중복 실행 방지)
                  const fetchOutfitData = async () => {
                    try {
                      const response = await api.get(`/api/chat/messages/${realChatMessageId}/recommendations`);

                      if (response.data?.recommendations && response.data.recommendations.length > 0) {
                        const backendRecommendations = response.data.recommendations;

                        // 옷 추천 API 호출을 위한 데이터 변환 (개선된 버전)
                        const outfitSets: OutfitSet[] = backendRecommendations.map((rec: any, index: number) => {
                          const items = rec.items || [];
                          const topItem = items.find((item: any) => item.clothingType === "상의");
                          const bottomItem = items.find((item: any) => item.clothingType === "하의");

                          console.log(`세트 ${index + 1} 원본 데이터:`, rec);
                          console.log('상의 아이템:', topItem);
                          console.log('하의 아이템:', bottomItem);

                          // AI가 이제 정확한 데이터셋 카테고리를 제공하므로 직접 사용
                          const topCategory = topItem?.categoryName || "t-shirt"; // AI가 제공한 정확한 카테고리 사용
                          const topColor = topItem?.color || "White";
                          const topMaterial = topItem?.material || "Cotton";

                          const bottomCategory = bottomItem?.categoryName || "bottom"; // 데이터셋에서 하의는 모두 "bottom"
                          const bottomColor = bottomItem?.color || "Black";
                          const bottomMaterial = bottomItem?.material || "Cotton";

                          console.log(`AI 추천 아이템 사용: ${topItem?.categoryName} (${topColor}, ${topMaterial})`);

                          const outfitSet = {
                            'set-index': index + 1,
                            top: {
                              category: topCategory,
                              color: topColor,
                              material: topMaterial
                            },
                            bottom: {
                              category: bottomCategory,
                              color: bottomColor,
                              material: bottomMaterial
                            }
                          };

                          console.log(`세트 ${index + 1} 최종 하둡 요청 데이터:`, outfitSet);
                          return outfitSet;
                        });

                        try {
                          console.log('하둡으로 전송할 전체 데이터:', outfitSets);
                          console.log('하둡 API 호출 시작...');

                          // 실제 옷 이미지 API 호출
                          const outfitResponse = await fetchOutfitImages(outfitSets);

                          console.log('하둡 API 응답:', JSON.stringify(outfitResponse, null, 2));

                          // 요청과 응답 매칭 검증
                          if (outfitResponse['outfit-sets-results']) {
                            outfitResponse['outfit-sets-results'].forEach((result: any, index: number) => {
                              const requestedSet = outfitSets[index];
                              console.log(`=== 세트 ${index + 1} 요청-응답 매칭 검증 ===`);
                              console.log('요청한 데이터:', requestedSet);
                              console.log('응답받은 데이터:', result);

                              // 하둡 응답 데이터에서 실제 카테고리/색상 추출 (파일명에서)
                              const topFilename = result?.top?.filename || '';
                              const bottomFilename = result?.bottom?.filename || '';

                              // 파일명에서 카테고리 추출 (예: "02t-shirt" -> "t-shirt")
                              const extractCategoryFromFilename = (filename: string) => {
                                const parts = filename.split('_');
                                const categoryPart = parts.find(part => part.includes('02t-shirt') || part.includes('04shirt') || part.includes('sweater') || part.includes('jumper'));
                                if (categoryPart) {
                                  if (categoryPart.includes('02t-shirt')) return 't-shirt';
                                  if (categoryPart.includes('04shirt')) return 'shirt';
                                  if (categoryPart.includes('sweater')) return 'sweater';
                                  if (categoryPart.includes('jumper')) return 'jumper';
                                }
                                return 'unknown';
                              };

                              const extractedTopCategory = extractCategoryFromFilename(topFilename);
                              const extractedBottomCategory = bottomFilename.includes('bottom') ? 'bottom' : 'unknown';

                              console.log('응답 파일명 분석:');
                              console.log('상의 파일명:', topFilename);
                              console.log('하의 파일명:', bottomFilename);
                              console.log('추출된 상의 카테고리:', extractedTopCategory);
                              console.log('추출된 하의 카테고리:', extractedBottomCategory);

                              console.log('매칭 상태:', {
                                요청상의: `${requestedSet?.top?.category}/${requestedSet?.top?.color}`,
                                응답상의: `${extractedTopCategory}/unknown`,
                                요청하의: `${requestedSet?.bottom?.category}/${requestedSet?.bottom?.color}`,
                                응답하의: `${extractedBottomCategory}/unknown`,
                                상의카테고리매칭: requestedSet?.top?.category === extractedTopCategory ? '✓' : '✗',
                                하의카테고리매칭: requestedSet?.bottom?.category === extractedBottomCategory ? '✓' : '✗',
                                응답파일명: { 상의: topFilename, 하의: bottomFilename }
                              });
                            });
                          }

                          // API 성공 시 백엔드에 이미지 데이터 저장 요청
                          const saveImageRequests = backendRecommendations.map(async (rec: any, index: number) => {
                            const outfitResult = outfitResponse['outfit-sets-results'].find(
                              result => result['set-index'] === index + 1
                            );

                            if (outfitResult) {
                              try {
                                await api.put(`/api/chat/messages/${realChatMessageId}/recommendations/${rec.setNumber}/images`, {
                                  topImage: {
                                    filename: outfitResult.top.filename,
                                    imageBase64: outfitResult.top.image_base64
                                  },
                                  bottomImage: {
                                    filename: outfitResult.bottom.filename,
                                    imageBase64: outfitResult.bottom.image_base64
                                  }
                                });
                              } catch (saveError) {
                              }
                            }
                          });

                          await Promise.all(saveImageRequests);

                        } catch (outfitApiError) {
                        } finally {
                          setIsImageLoading(false);
                        }
                      }
                    } catch (error) {
                      setIsImageLoading(false);
                    }
                  };

                  // 중복 실행 방지를 위해 setTimeout으로 한 번만 실행
                  setTimeout(fetchOutfitData, 0);
                }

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
                      ? { ...msg, message: finalMessage, isCompleted: true }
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
            }
          }
        }
      }
    } catch (error) {
      // 에러 발생 시 AI 메시지 업데이트
      setMessages(prev =>
        prev.map(msg =>
          msg.id === aiMessageId
            ? { ...msg, message: 'AI 서버에 연결할 수 없습니다. 나중에 다시 시도해주세요.', isCompleted: true }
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
      <div className="min-h-screen bg-white  flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="text-gray-600">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="h-screen  relative overflow-hidden"
      style={{
        backgroundColor: '#023534',
        backgroundImage: 'linear-gradient(135deg, #023534 0%, #024a4a 100%)',
      }}
    >
      {/* 사이드바 오버레이 */}
      <ChatHistorySidebar
        isExpanded={sidebarExpanded}
        onToggle={toggleSidebar}
        currentSessionId={sessionId}
        onSelectSession={handleSelectSession}
        onNewChat={handleNewChat}
      />

      {/* 메인 컨텐츠 영역 - 전체 화면 사용 */}
      <div className="flex flex-col h-full w-full overflow-hidden relative">
        {/* 햄버거 버튼 - 사이드바가 닫혀있을 때만 표시 */}
        {!sidebarExpanded && (
          <button
            onClick={toggleSidebar}
            className={`fixed top-4 left-4 z-30 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg shadow-lg transition-all ${isMobile ? 'w-10 h-10' : 'w-12 h-12'}`}
          >
            <svg className={`mx-auto ${isMobile ? 'w-5 h-5' : 'w-6 h-6'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        )}
        {/* 헤더 */}
        <header className={`bg-[#01282a] border-b border-white/10 flex-shrink-0 ${isMobile ? 'px-4 py-3' : 'px-6 py-4'}`}>
          <div className="flex items-center justify-between max-w-5xl mx-auto">
            <div className={`flex items-center ${isMobile ? 'gap-2 ml-12' : 'gap-3 ml-16'}`}>
               <h1 className={`font-bold text-white ${isMobile ? 'text-base' : 'text-lg'}`} style={{ fontFamily: 'YeogiOttaeJalnanGothic, sans-serif' }}>스타일 추천</h1>
              <div className={`border-l border-gray-600 ${isMobile ? 'h-4 mx-2' : 'h-6 mx-2'}`}></div>
              <p className={`text-gray-300 font-semibold ${isMobile ? 'text-xs' : 'text-sm'}`} style={{ fontFamily: 'Inter-Medium, sans-serif' }}>
                {sessionTitle || (sessionId ? `대화 #${sessionId}` : '새로운 대화')}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => window.history.back()}
                className={`bg-white/5 border border-white/10 rounded-lg text-gray-300 hover:bg-white/10 hover:border-white/20 transition-all ${isMobile ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'}`}
                style={{ fontFamily: 'Helvetica, sans-serif' }}
              >
                뒤로가기
              </button>
            </div>
          </div>
      </header>

      {/* 메인 채팅 영역 */}
        <main className="flex-1 flex flex-col w-full overflow-hidden">
          {isWaitingForChat ? (
            /* 대화 대기 화면 - Claude 스타일 */
            <div className={`flex-1 flex flex-col items-center justify-center ${isMobile ? 'px-4' : 'px-6'}`}>
              <div className={`text-center max-w-2xl ${isMobile ? 'mb-8' : 'mb-12'}`}>
                <div className={`bg-gradient-to-br from-emerald-400 to-teal-500 rounded-2xl flex items-center justify-center mx-auto ${isMobile ? 'w-12 h-12 mb-4' : 'w-16 h-16 mb-6'}`}>
                  <svg className={`text-white ${isMobile ? 'w-6 h-6' : 'w-9 h-9'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
                  </svg>
                </div>
                <h2 className={`font-bold text-white ${isMobile ? 'text-2xl mb-2' : 'text-4xl mb-3'}`} style={{ fontFamily: 'YeogiOttaeJalnanGothic, sans-serif' }}>
                  안녕하세요!
                </h2>
                <p className={`text-gray-400 leading-relaxed ${isMobile ? 'text-base mb-6' : 'text-lg mb-8'}`} style={{ fontFamily: 'Inter-Medium, sans-serif' }}>
                  AI 패션 컨설턴트가 상황에 맞는 완벽한 스타일을 제안해드립니다
                </p>

                <div className={`grid gap-3 ${isMobile ? 'grid-cols-1 mb-6' : 'grid-cols-1 md:grid-cols-2 mb-8'}`}>
                  <div
                    className={`bg-white/5 border border-white/10 rounded-xl text-left hover:bg-white/10 transition-all cursor-pointer ${isMobile ? 'p-3' : 'p-4'}`}
                    onClick={() => {
                      setInputMessage("친구들과 영화관 갈 때 입을 옷");
                      inputRef.current?.focus();
                    }}
                  >
                    <p className={`text-gray-300 ${isMobile ? 'text-xs' : 'text-sm'}`} style={{ fontFamily: 'Inter-Medium, sans-serif' }}>"친구들과 영화관 갈 때 입을 옷"</p>
                  </div>
                  <div
                    className={`bg-white/5 border border-white/10 rounded-xl text-left hover:bg-white/10 transition-all cursor-pointer ${isMobile ? 'p-3' : 'p-4'}`}
                    onClick={() => {
                      setInputMessage("주말 카페 갈 때 입을 편한 옷");
                      inputRef.current?.focus();
                    }}
                  >
                    <p className={`text-gray-300 ${isMobile ? 'text-xs' : 'text-sm'}`} style={{ fontFamily: 'Inter-Medium, sans-serif' }}>"주말 카페 갈 때 입을 편한 옷"</p>
                  </div>
                  <div
                    className={`bg-white/5 border border-white/10 rounded-xl text-left hover:bg-white/10 transition-all cursor-pointer ${isMobile ? 'p-3' : 'p-4'}`}
                    onClick={() => {
                      setInputMessage("겨울 데이트룩 추천");
                      inputRef.current?.focus();
                    }}
                  >
                    <p className={`text-gray-300 ${isMobile ? 'text-xs' : 'text-sm'}`} style={{ fontFamily: 'Inter-Medium, sans-serif' }}>"겨울 데이트룩 추천"</p>
                  </div>
                  <div
                    className={`bg-white/5 border border-white/10 rounded-xl text-left hover:bg-white/10 transition-all cursor-pointer ${isMobile ? 'p-3' : 'p-4'}`}
                    onClick={() => {
                      setInputMessage("친구 결혼식 하객 룩");
                      inputRef.current?.focus();
                    }}
                  >
                    <p className={`text-gray-300 ${isMobile ? 'text-xs' : 'text-sm'}`} style={{ fontFamily: 'Inter-Medium, sans-serif' }}>"친구 결혼식 하객 룩"</p>
                  </div>
                </div>
              </div>

              {/* 중앙 정렬된 입력 영역 */}
              <div className={`w-full max-w-3xl ${isMobile ? 'pb-6' : 'pb-8'}`}>
                <div className="relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="메시지를 입력하세요..."
                    className={`w-full bg-[#01282a] border border-white/20 rounded-2xl outline-none  text-white placeholder-gray-500 disabled:bg-gray-900/50 disabled:cursor-not-allowed focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all shadow-lg ${isMobile ? 'pl-4 pr-10 py-3 text-sm' : 'pl-5 pr-12 py-4 text-base'}`}
                    style={{ fontFamily: 'Inter-Medium, sans-serif' }}
                    disabled={isLoading}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={isLoading || !inputMessage.trim()}
                    className={`absolute top-1/2 -translate-y-1/2 rounded-xl transition-all ${isMobile ? 'right-1.5 p-1.5' : 'right-2 p-2'} ${
                      inputMessage.trim()
                        ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white hover:shadow-lg hover:scale-105 cursor-pointer'
                        : 'bg-gray-800 text-gray-600 cursor-not-allowed'
                    }`}
                  >
                    <svg className={`fill="none" stroke="currentColor" viewBox="0 0 24 24" ${isMobile ? 'w-4 h-4' : 'w-5 h-5'}`}>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* 채팅 진행 중 화면 */
            <div className="flex-1 flex flex-col overflow-hidden relative">
              <div className="flex-1 overflow-y-auto">
                <div className={`max-w-4xl mx-auto w-full flex-1 flex flex-col ${isMobile ? 'pt-3 pb-24' : 'pt-6 pb-32'}`}>
                  <div className={`flex flex-col flex-1 ${isMobile ? 'gap-3 px-4' : 'gap-6 px-6'}`}>
                    {messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} items-start group ${isMobile ? 'gap-2' : 'gap-3'}`}
                      >
                        {message.sender === 'ai' && (
                          <div className={`bg-gradient-to-br from-emerald-400 to-teal-500 rounded-lg flex items-center justify-center text-white flex-shrink-0 shadow-md ${isMobile ? 'w-6 h-6' : 'w-8 h-8'}`}>
                            <svg className={`fill="none" stroke="currentColor" viewBox="0 0 24 24" ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`}>
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                            </svg>
                          </div>
                        )}
                        <div
                          className={`max-w-[90%] sm:max-w-3xl ${
                            message.sender === 'user'
                              ? `bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg ${isMobile ? 'px-3 py-2 rounded-lg text-sm' : 'px-5 py-3 rounded-xl text-base'}`
                              : `bg-[#01282a] border border-white/10 text-gray-100 rounded-2xl shadow-xl ${isMobile ? 'px-3 py-2.5 text-sm' : 'px-5 py-4 text-base'}`
                          }`}
                        >
                          {message.sender === 'ai' && message.message === 'LOADING_STARS_ANIMATION' ? (
                            <div className={`flex items-center justify-center gap-2 ${isMobile ? 'py-1' : 'py-1.5'}`}>
                              <StarLoadingSpinner size={isMobile ? 16 : 20} className="py-0" />
                            </div>
                          ) : (
                            <div
                              className="leading-relaxed whitespace-pre-wrap m-0"
                              dangerouslySetInnerHTML={{
                                __html: (message.message || '')
                                  .replace(/\n/g, '<br />')
                                  .replace(/\r\n/g, '<br />')
                                  .replace(/\r/g, '<br />')
                                  .replace(/(<br\s?\/?>\s*){2,}/g, '<br />')
                              }}
                            />
                          )}

                          {message.sender === 'ai' && message.isCompleted && isClothingRecommendation(message.message || '') && (
                            <div className={`border-t border-white/10 ${isMobile ? 'mt-3 pt-2' : 'mt-4 pt-3'}`}>
                              <button
                                onClick={() => handleRecommendationClick(message.message || '', message.id)}
                                disabled={isImageLoading}
                                className={`bg-gradient-to-br from-emerald-400 to-teal-500 hover:from-emerald-500 hover:to-teal-600 text-white border-none rounded-xl font-semibold cursor-pointer flex items-center gap-2 transition-all hover:shadow-lg hover:scale-105 ${isImageLoading ? 'opacity-50 cursor-not-allowed' : ''} ${isMobile ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'}`}
                              >
                                {isImageLoading ? (
                                  <>
                                    <svg className={`animate-spin fill="none" viewBox="0 0 24 24" ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`}>
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    {isMobile ? '생성 중...' : '이미지 생성 중...'}
                                  </>
                                ) : (
                                  <>
                                    <svg className={`fill="none" stroke="currentColor" viewBox="0 0 24 24" ${isMobile ? 'w-0 h-3' : 'w-0 h-4'}`}>
                                      
                                    </svg>
                                    <span style={{ fontFamily: 'Escoredream, sans-serif' }}>{isMobile ? '옷 추천 보기' : '옷 추천 보기'}</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}

                          <p className={`opacity-50 m-0 ${isMobile ? 'text-[9px] mt-1.5' : 'text-xs mt-2.5'}`}>
                            {message.timestamp.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    ))}
                    <div ref={messagesEndRef} />
                  </div>
                </div>
              </div>

            {/* 입력 영역 - 하단 고정 */}
            <div className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#023534] via-[#023534]/95 to-transparent ${isMobile ? 'pt-6 pb-4' : 'pt-8 pb-6'}`}>
              <div className={`max-w-4xl mx-auto w-full ${isMobile ? 'px-4' : 'px-6'}`}>
                <div className="relative">
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="메시지를 입력하세요..."
                    className={`w-full bg-[#01282a] border border-white/20 rounded-2xl outline-none  text-white placeholder-gray-500 disabled:bg-gray-900/50 disabled:cursor-not-allowed focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all shadow-lg ${isMobile ? 'pl-4 pr-10 py-3 text-sm' : 'pl-5 pr-12 py-4 text-base'}`}
                    style={{ fontFamily: 'Inter-Medium, sans-serif' }}
                    disabled={isLoading}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={isLoading || !inputMessage.trim()}
                    className={`absolute top-1/2 -translate-y-1/2 rounded-xl transition-all ${isMobile ? 'right-1.5 p-1.5' : 'right-2 p-2'} ${
                      inputMessage.trim()
                        ? 'bg-gradient-to-br from-emerald-400 to-teal-500 text-white hover:shadow-lg hover:scale-105 cursor-pointer'
                        : 'bg-gray-800 text-gray-600 cursor-not-allowed'
                    }`}
                  >
                    <svg className={`fill="none" stroke="currentColor" viewBox="0 0 24 24" ${isMobile ? 'w-6 h-6' : 'w-6 h-6'}`}>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                  </button>
                </div>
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