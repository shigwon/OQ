import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

// 자동 루프를 위한 커스텀 훅
const useAutoLoop = (speed: number = 50, pauseOnHover: boolean = true) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const rafRef = useRef<number | null>(null);
  const offsetRef = useRef(0);

  const animate = useCallback(() => {
    if (!trackRef.current) return;

    const target = pauseOnHover && isHovered ? 0 : speed;
    offsetRef.current += target * 0.016; // 60fps 기준

    // 루프를 위해 오프셋 리셋
    const trackWidth = trackRef.current.scrollWidth / 2; // 복사본이 2개이므로
    if (offsetRef.current >= trackWidth) {
      offsetRef.current = 0;
    }

    trackRef.current.style.transform = `translate3d(-${offsetRef.current}px, 0, 0)`;
    rafRef.current = requestAnimationFrame(animate);
  }, [speed, isHovered, pauseOnHover]);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(animate);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [animate]);

  return {
    trackRef,
    isHovered,
    setIsHovered
  };
};

// 자동 루프 카드 컴포넌트
const AutoLoopCards = ({ 
  items, 
  speed = 50, 
  categoryName,
  selectedCards,
  onCardSelect 
}: { 
  items: number[], 
  speed?: number,
  categoryName: string,
  selectedCards: Set<string>,
  onCardSelect: (cardId: string) => void
}) => {
  const { trackRef, isHovered, setIsHovered } = useAutoLoop(speed);

  return (
    <div 
      className="relative overflow-hidden"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div 
        ref={trackRef}
        className="flex gap-24"
        style={{ width: '200%' }}
      >
        {/* 원본 카드들 */}
        <div className="flex gap-24">
          {items.map((item) => {
            const cardId = `${categoryName}-${item}`;
            const isSelected = selectedCards.has(cardId);
            return (
              <div
                key={`original-${item}`}
                onClick={() => onCardSelect(cardId)}
                className={`w-32 h-32 rounded-lg cursor-pointer hover:w-36 hover:h-36 transition-all duration-300 ease-in-out flex-shrink-0 ${
                  isSelected 
                    ? 'bg-amber-100 border-2 border-amber-600' 
                    : 'bg-gray-100 border-2 border-amber-950 hover:border-amber-950'
                }`}
              >
                {isSelected && (
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="w-6 h-6 bg-amber-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-bold">✓</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {/* 복사본 카드들 (루프용) */}
        <div className="flex gap-24">
          {items.map((item) => {
            const cardId = `${categoryName}-${item}`;
            const isSelected = selectedCards.has(cardId);
            return (
              <div
                key={`copy-${item}`}
                onClick={() => onCardSelect(cardId)}
                className={`w-32 h-32 rounded-lg cursor-pointer hover:w-36 hover:h-36 transition-all duration-300 ease-in-out flex-shrink-0 ${
                  isSelected 
                    ? 'bg-amber-100 border-2 border-amber-600' 
                    : 'bg-gray-100 border-2 border-amber-950 hover:border-amber-950'
                }`}
              >
                {isSelected && (
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="w-6 h-6 bg-amber-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-sm font-bold">✓</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const SurveyPage = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'전체' | '남자' | '여자'>('전체');
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set());
  const [progressCount, setProgressCount] = useState(0);

  // 모델 선택 버튼 클릭 핸들러
  const handleModelSelectClick = () => {
    if (selectedCards.size >= 2) {
      navigate('/select-model');
    }
  };

  // 성별 선택 핸들러
  const handleGenderSelect = (gender: '전체' | '남자' | '여자') => {
    setActiveTab(gender);
  };

  // 카드 선택 핸들러
  const handleCardSelect = (cardId: string) => {
    setSelectedCards(prev => {
      const newSelected = new Set(prev);
      if (newSelected.has(cardId)) {
        newSelected.delete(cardId);
      } else {
        if (newSelected.size < 4) {
          newSelected.add(cardId);
        }
      }
      setProgressCount(newSelected.size);
      return newSelected;
    });
  };

  return (
    <div className="min-h-screen p-5 bg-blue-950">
      <div className="bg-white min-h-screen rounded-2xl drop-shadow-2xl mx-auto p-8 w-full max-w-6xl flex flex-col">
        {/* 헤더 섹션 */}
        <div className="flex justify-between items-center mb-8">
          {/* 왼쪽: 제목과 설명 */}
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">스타일 선호도 조사</h1>
            <p className="text-sm text-gray-600">선호하는 스타일을 선택해주세요 (최소 2개, 최대 4개)</p>
          </div>

         

          {/* 오른쪽: 모델 선택 버튼 */}
          <button
            onClick={handleModelSelectClick}
            disabled={selectedCards.size < 2}
            className={`border-2 px-6 py-3 rounded-lg font-medium transition-all duration-1000 ${
              selectedCards.size >= 2
                ? 'border-yellow-900 text-yellow-900 cursor-pointer hover:bg-amber-950 hover:text-white hover:border-amber-950 hover:scale-105'
                : 'border-gray-300 text-gray-400 cursor-not-allowed'
            }`}
          >
            모델선택
          </button>
        </div>



        {/* 구분선 */}
        <div className="border-t border-gray-200 mb-8"></div>

        {/* CheckBar: 진행 표시 */}
        <div className="flex gap-2 justify-center mb-8">
          {[1, 2, 3, 4].map((step) => (
            <div 
              key={step}
              className={`w-3 h-3 rounded-full transition-colors duration-300 ${
                step <= progressCount ? 'bg-amber-600' : 'bg-gray-300'
              }`}
            ></div>
          ))}
        </div>


        {/* 성별/카테고리 선택 */}
        <div className="flex justify-center mb-12">
          <div className="bg-gray-100 rounded-lg p-1 flex relative">
            {/* 슬라이딩 배경 */}
            <div 
              className="absolute top-1 bottom-1 bg-white rounded-md shadow-sm transition-all duration-300 ease-in-out"
              style={{
                width: 'calc(33.333% - 2px)',
                left: activeTab === '전체' ? '4px' : 
                      activeTab === '남자' ? 'calc(33.333% + 2px)' : 
                      'calc(66.666% + 2px)'
              }}
            />
            
            {/* 버튼들 */}
            <button 
              onClick={() => handleGenderSelect('전체')}
              className={`relative z-10 px-6 py-2 rounded-md font-medium transition-colors duration-300 cursor-pointer ${
                activeTab === '전체' ? 'text-gray-800' : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              전체
            </button>
            <button 
              onClick={() => handleGenderSelect('남자')}
              className={`relative z-10 px-6 py-2 rounded-md font-medium transition-colors duration-300 cursor-pointer ${
                activeTab === '남자' ? 'text-gray-800' : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              남자
            </button>
            <button 
              onClick={() => handleGenderSelect('여자')}
              className={`relative z-10 px-6 py-2 rounded-md font-medium transition-colors duration-300 cursor-pointer ${
                activeTab === '여자' ? 'text-gray-800' : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              여자
            </button>
          </div>
        </div>

        {/* 스타일 카테고리 섹션들 */}
        <div 
          className="space-y-8 overflow-y-auto max-h-[60vh] scrollbar-hide" 
          style={{ 
            scrollbarWidth: 'none', 
            msOverflowStyle: 'none'
          }}
        >
          {/* 캐주얼 섹션 */}
          <div>
            <div className="bg-white border-[1.5px] border-amber-950 text-amber-950 px-4 py-2 rounded-lg inline-block mb-4">
              캐주얼
            </div>
            <AutoLoopCards 
              items={[1, 2, 3, 4, 5, 6, 7, 8]} 
              speed={30} 
              categoryName="캐주얼"
              selectedCards={selectedCards}
              onCardSelect={handleCardSelect}
            />
          </div>

          {/* 스트릿 섹션 */}
          <div>
            <div className="bg-white border-[1.5px] border-amber-950 text-amber-950 px-4 py-2 rounded-lg inline-block mb-4">
              스트릿
            </div>
            <AutoLoopCards 
              items={[1, 2, 3, 4, 5, 6, 7, 8]} 
              speed={40} 
              categoryName="스트릿"
              selectedCards={selectedCards}
              onCardSelect={handleCardSelect}
            />
          </div>

          {/* 포멀 섹션 */}
          <div>
            <div className="bg-white border-[1.5px] border-amber-950 text-amber-950 px-4 py-2 rounded-lg inline-block mb-4">
              포멀
            </div>
            <AutoLoopCards 
              items={[1, 2, 3, 4, 5, 6, 7, 8]} 
              speed={35} 
              categoryName="포멀"
              selectedCards={selectedCards}
              onCardSelect={handleCardSelect}
            />
          </div>

          {/* 스포티 섹션 */}
          <div>
            <div className="bg-white border-[1.5px] border-amber-950 text-amber-950 px-4 py-2 rounded-lg inline-block mb-4">
              스포티
            </div>
            <AutoLoopCards 
              items={[1, 2, 3, 4, 5, 6, 7, 8]} 
              speed={45} 
              categoryName="스포티"
              selectedCards={selectedCards}
              onCardSelect={handleCardSelect}
            />
          </div>

          {/* 빈티지 섹션 */}
          <div>
            <div className="bg-white border-[1.5px] border-amber-950 text-amber-950 px-4 py-2 rounded-lg inline-block mb-4">
              빈티지
            </div>
            <AutoLoopCards 
              items={[1, 2, 3, 4, 5, 6, 7, 8]} 
              speed={25} 
              categoryName="빈티지"
              selectedCards={selectedCards}
              onCardSelect={handleCardSelect}
            />
          </div>

          {/* 모던 섹션 */}
          <div>
            <div className="bg-white border-[1.5px] border-amber-950 text-amber-950 px-4 py-2 rounded-lg inline-block mb-4">
              모던
            </div>
            <AutoLoopCards 
              items={[1, 2, 3, 4, 5, 6, 7, 8]} 
              speed={50} 
              categoryName="모던"
              selectedCards={selectedCards}
              onCardSelect={handleCardSelect}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default SurveyPage;