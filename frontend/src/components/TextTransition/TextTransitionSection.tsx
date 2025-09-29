import React, { useRef } from 'react';
import { motion, useTransform } from 'framer-motion';
import { useScrollProgress } from '../../hooks/useScrollProgress';
import { useTextTransition } from '../../hooks/useSequentialAnimation';
import { useViewportHeight } from '../../hooks/useViewportHeight';

interface TextTransitionSectionProps {
  texts: string[];
  className?: string;
  containerHeight?: string;
  textStyle?: React.CSSProperties;
  animationConfig?: {
    sectionDuration: number; // 각 텍스트 섹션 지속 시간 (스크롤 픽셀)
    transitionDuration: number; // 전환 애니메이션 시간 (스크롤 픽셀)
    startOffset: number; // 시작 오프셋
  };
}

const defaultAnimationConfig = {
  sectionDuration: 800, // 800px 스크롤당 하나의 텍스트 섹션
  transitionDuration: 200, // 200px 동안 전환 애니메이션
  startOffset: 800, // Hero 섹션 이후부터 시작
};

const defaultTextStyle: React.CSSProperties = {
  fontSize: '3.5rem',
  fontWeight: 'bold',
  fontFamily: 'Inter-Bold, Helvetica',
  color: '#000000',
  textAlign: 'center',
  lineHeight: '1.2',
  maxWidth: '80%',
};

export const TextTransitionSection: React.FC<TextTransitionSectionProps> = ({
  texts,
  className = '',
  containerHeight = '100vh',
  textStyle = defaultTextStyle,
  animationConfig = defaultAnimationConfig
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScrollProgress();
  const { height: viewportHeight } = useViewportHeight();

  // 텍스트 섹션 구성
  const sections = texts.map((text, index) => ({
    text,
    startScroll: animationConfig.startOffset + (index * animationConfig.sectionDuration),
    endScroll: animationConfig.startOffset + ((index + 1) * animationConfig.sectionDuration),
  }));

  const textAnimations = useTextTransition({ scrollY, sections });

  return (
    <div 
      ref={containerRef}
      className={`relative w-full overflow-hidden ${className}`}
      style={{ height: containerHeight }}
    >
      {textAnimations.map((animation, index) => (
        <motion.div
          key={`text-transition-${index}`}
          className="absolute inset-0 flex items-center justify-center px-8"
          style={{ 
            y: animation.y,
            opacity: animation.opacity,
          }}
        >
          <h1 style={textStyle}>
            {animation.text}
          </h1>
        </motion.div>
      ))}
      
      {/* 스크롤 진행 표시기 (개발용 - 나중에 제거 가능) */}
      {true && (
        <motion.div 
          className="fixed top-4 right-4 bg-black/80 text-white p-3 rounded text-xs z-50 font-mono"
          style={{
            // scrollY 값이 변경될 때마다 리렌더링되도록 함
            opacity: useTransform(scrollY, (value) => 1),
          }}
        >
          <div>📍 Text Transition Debug</div>
          <motion.div style={{ color: useTransform(scrollY, (value) => '#fff') }}>
            Current Scroll: {Math.round(scrollY.get())}px
          </motion.div>
          <div>Start Offset: {animationConfig.startOffset}px</div>
          <div>Section Duration: {animationConfig.sectionDuration}px</div>
          <div>Sections: {sections.length}</div>
          <div>---</div>
          {sections.map((section, index) => {
            const isActive = scrollY.get() >= section.startScroll && scrollY.get() <= section.endScroll;
            return (
              <motion.div 
                key={index} 
                style={{
                  color: useTransform(scrollY, (value) => 
                    value >= section.startScroll && value <= section.endScroll ? '#fde047' : '#9ca3af'
                  ),
                  fontWeight: useTransform(scrollY, (value) => 
                    value >= section.startScroll && value <= section.endScroll ? 'bold' : 'normal'
                  ),
                }}
              >
                Text {index + 1}: {section.startScroll}-{section.endScroll}px
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
};

export default TextTransitionSection;
