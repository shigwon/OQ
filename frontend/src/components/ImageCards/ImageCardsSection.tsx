import React, { useRef } from 'react';
import { motion, useTransform } from 'framer-motion';
import { useScrollProgress } from '../../hooks/useScrollProgress';
import { useSequentialAnimation } from '../../hooks/useSequentialAnimation';
import { useViewportHeight } from '../../hooks/useViewportHeight';

interface ImageCard {
  id: string | number;
  src: string;
  alt: string;
  title?: string;
  description?: string;
}

interface ImageCardsSectionProps {
  cards: ImageCard[];
  className?: string;
  containerHeight?: string;
  cardStyle?: React.CSSProperties;
  animationConfig?: {
    startScroll: number; // 애니메이션 시작 스크롤 위치
    endScroll: number; // 애니메이션 끝 스크롤 위치
    staggerDelay: number; // 각 카드 간 지연 시간 (스크롤 픽셀)
    cardInitialY: string; // 카드 초기 Y 위치
    cardFinalY: string; // 카드 최종 Y 위치
  };
  layout?: 'horizontal' | 'grid' | 'cascade';
}

const defaultAnimationConfig = {
  startScroll: 2400, // 텍스트 전환 이후 시작
  endScroll: 3200, // 800px 동안 애니메이션
  staggerDelay: 100, // 100px마다 다음 카드 시작
  cardInitialY: "300px", // 화면 아래에서 시작
  cardFinalY: "0px", // 원래 위치로 이동
};

const defaultCardStyle: React.CSSProperties = {
  width: '400px',
  height: '320px',
  borderRadius: '16px',
  boxShadow: '0 20px 40px rgba(0, 0, 0, 0.1)',
  overflow: 'hidden',
  backgroundColor: '#ffffff',
};

export const ImageCardsSection: React.FC<ImageCardsSectionProps> = ({
  cards,
  className = '',
  containerHeight = '100vh',
  cardStyle = defaultCardStyle,
  animationConfig = defaultAnimationConfig,
  layout = 'horizontal'
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScrollProgress();
  const { width: viewportWidth } = useViewportHeight();

  const { getItemY, getItemOpacity } = useSequentialAnimation({
    scrollY,
    startScroll: animationConfig.startScroll,
    endScroll: animationConfig.endScroll,
    staggerDelay: animationConfig.staggerDelay,
    itemCount: cards.length,
  });

  // 레이아웃별 카드 위치 계산
  const getCardPosition = (index: number) => {
    switch (layout) {
      case 'horizontal':
        const totalWidth = cards.length * (cardStyle.width as number || 400) + (cards.length - 1) * 32;
        const startX = (viewportWidth - totalWidth) / 2;
        return {
          left: startX + index * ((cardStyle.width as number || 400) + 32),
          bottom: '10%',
        };
      
      case 'grid':
        const cols = Math.ceil(Math.sqrt(cards.length));
        const row = Math.floor(index / cols);
        const col = index % cols;
        return {
          left: `${20 + col * 30}%`,
          bottom: `${20 + row * 40}%`,
        };
      
      case 'cascade':
        return {
          left: `${20 + index * 15}%`,
          bottom: `${10 + index * 5}%`,
        };
      
      default:
        return { left: '50%', bottom: '10%' };
    }
  };

  return (
    <div 
      ref={containerRef}
      className={`relative w-full overflow-hidden ${className}`}
      style={{ height: containerHeight }}
    >
      {cards.map((card, index) => {
        const position = getCardPosition(index);
        
        return (
          <motion.div
            key={`image-card-${card.id}`}
            className="absolute"
            style={{
              ...position,
              y: getItemY(index),
              opacity: getItemOpacity(index),
              transform: layout === 'horizontal' ? 'translateX(-50%)' : 'none',
            }}
          >
            <div 
              style={cardStyle}
              className="group cursor-pointer transition-transform duration-300 hover:scale-105"
            >
              <img
                src={card.src}
                alt={card.alt}
                className="w-full h-full object-cover"
                style={{ borderRadius: 'inherit' }}
              />
              
              {/* 카드 오버레이 (제목, 설명이 있는 경우) */}
              {(card.title || card.description) && (
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-6">
                  {card.title && (
                    <h3 className="text-white font-bold text-xl mb-2">{card.title}</h3>
                  )}
                  {card.description && (
                    <p className="text-white/90 text-sm">{card.description}</p>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        );
      })}

      {/* 스크롤 진행 표시기 (개발용) */}
      {true && (
        <motion.div 
          className="fixed top-[280px] right-4 bg-blue-900/80 text-white p-3 rounded text-xs z-50 font-mono"
          style={{
            opacity: useTransform(scrollY, (value) => 1),
          }}
        >
          <div>🎴 Image Cards Debug</div>
          <motion.div style={{ color: useTransform(scrollY, (value) => '#fff') }}>
            Current Scroll: {Math.round(scrollY.get())}px
          </motion.div>
          <div>Start: {animationConfig.startScroll}px</div>
          <div>End: {animationConfig.endScroll}px</div>
          <div>Stagger: {animationConfig.staggerDelay}px</div>
          <div>Cards: {cards.length}</div>
          <div>Layout: {layout}</div>
          <div>---</div>
          {cards.map((card, index) => {
            const cardStart = animationConfig.startScroll + (index * animationConfig.staggerDelay);
            const cardEnd = animationConfig.endScroll + (index * animationConfig.staggerDelay);
            return (
              <motion.div 
                key={index}
                style={{
                  color: useTransform(scrollY, (value) => 
                    value >= cardStart && value <= cardEnd ? '#fde047' : '#9ca3af'
                  ),
                  fontWeight: useTransform(scrollY, (value) => 
                    value >= cardStart && value <= cardEnd ? 'bold' : 'normal'
                  ),
                }}
              >
                Card {index + 1}: {cardStart}-{cardEnd}px
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
};

export default ImageCardsSection;
