import { useTransform, MotionValue } from 'framer-motion';
import { useMemo } from 'react';

interface SequentialAnimationConfig {
  scrollY: MotionValue<number>;
  startScroll: number;
  endScroll: number;
  staggerDelay: number;
  itemCount: number;
}

interface SequentialAnimationReturn {
  getItemY: (index: number) => MotionValue<string>;
  getItemOpacity: (index: number) => MotionValue<number>;
}

/**
 * 순차적 애니메이션을 관리하는 커스텀 훅
 * 최대 5개 아이템까지 지원 (Hook 규칙 준수)
 */
export const useSequentialAnimation = (config: SequentialAnimationConfig): SequentialAnimationReturn => {
  const { scrollY, startScroll, endScroll, staggerDelay, itemCount } = config;

  // 최대 5개 아이템의 애니메이션을 미리 정의 (Hook 규칙 준수)
  const item0Y = useTransform(scrollY, [startScroll + (0 * staggerDelay), endScroll + (0 * staggerDelay)], ["200px", "0px"]);
  const item0Opacity = useTransform(scrollY, [startScroll + (0 * staggerDelay), endScroll + (0 * staggerDelay)], [0, 1]);

  const item1Y = useTransform(scrollY, [startScroll + (1 * staggerDelay), endScroll + (1 * staggerDelay)], ["200px", "0px"]);
  const item1Opacity = useTransform(scrollY, [startScroll + (1 * staggerDelay), endScroll + (1 * staggerDelay)], [0, 1]);

  const item2Y = useTransform(scrollY, [startScroll + (2 * staggerDelay), endScroll + (2 * staggerDelay)], ["200px", "0px"]);
  const item2Opacity = useTransform(scrollY, [startScroll + (2 * staggerDelay), endScroll + (2 * staggerDelay)], [0, 1]);

  const item3Y = useTransform(scrollY, [startScroll + (3 * staggerDelay), endScroll + (3 * staggerDelay)], ["200px", "0px"]);
  const item3Opacity = useTransform(scrollY, [startScroll + (3 * staggerDelay), endScroll + (3 * staggerDelay)], [0, 1]);

  const item4Y = useTransform(scrollY, [startScroll + (4 * staggerDelay), endScroll + (4 * staggerDelay)], ["200px", "0px"]);
  const item4Opacity = useTransform(scrollY, [startScroll + (4 * staggerDelay), endScroll + (4 * staggerDelay)], [0, 1]);

  const animations = [
    { y: item0Y, opacity: item0Opacity },
    { y: item1Y, opacity: item1Opacity },
    { y: item2Y, opacity: item2Opacity },
    { y: item3Y, opacity: item3Opacity },
    { y: item4Y, opacity: item4Opacity },
  ];

  return {
    getItemY: (index: number) => animations[index]?.y || item0Y,
    getItemOpacity: (index: number) => animations[index]?.opacity || item0Opacity,
  };
};

/**
 * 텍스트 전환 애니메이션을 위한 특화된 훅
 */
interface TextTransitionConfig {
  scrollY: MotionValue<number>;
  sections: Array<{
    startScroll: number;
    endScroll: number;
    text: string;
  }>;
}

export const useTextTransition = (config: TextTransitionConfig) => {
  const { scrollY, sections } = config;

  // 최대 3개 텍스트 섹션까지 지원 (Hook 규칙 준수)
  const section0 = sections[0];
  const section1 = sections[1];
  const section2 = sections[2];

  // 첫 번째 텍스트
  const text0Y = useTransform(scrollY, 
    [0, section0?.startScroll || 0, section0?.endScroll || 1000, section1?.startScroll || 1400], 
    ["0%", "0%", "0%", "-100%"]
  );
  const text0Opacity = useTransform(scrollY, 
    [(section0?.startScroll || 0) - 200, section0?.startScroll || 0, section0?.endScroll || 1000, (section0?.endScroll || 1000) + 200], 
    [0, 1, 1, 0]
  );

  // 두 번째 텍스트
  const text1Y = useTransform(scrollY, 
    [section0?.endScroll || 1000, section1?.startScroll || 1000, section1?.endScroll || 2000, section2?.startScroll || 2000], 
    ["100%", "0%", "0%", "-100%"]
  );
  const text1Opacity = useTransform(scrollY, 
    [(section1?.startScroll || 1000) - 200, section1?.startScroll || 1000, section1?.endScroll || 2000, (section1?.endScroll || 2000) + 200], 
    [0, 1, 1, 0]
  );

  // 세 번째 텍스트
  const text2Y = useTransform(scrollY, 
    [section1?.endScroll || 2000, section2?.startScroll || 2000, section2?.endScroll || 3000, (section2?.endScroll || 3000) + 400], 
    ["100%", "0%", "0%", "0%"]
  );
  const text2Opacity = useTransform(scrollY, 
    [(section2?.startScroll || 2000) - 200, section2?.startScroll || 2000, section2?.endScroll || 3000, (section2?.endScroll || 3000) + 200], 
    [0, 1, 1, 0]
  );

  const animations = [
    { y: text0Y, opacity: text0Opacity, text: section0?.text || "" },
    { y: text1Y, opacity: text1Opacity, text: section1?.text || "" },
    { y: text2Y, opacity: text2Opacity, text: section2?.text || "" },
  ];

  return animations.slice(0, sections.length);
};
