import { useScroll, useTransform, MotionValue, useMotionValue } from 'framer-motion';
import { useEffect } from 'react';
import type { RefObject } from 'react';

interface ScrollProgressConfig {
  container?: RefObject<HTMLElement>;
  offset?: [string, string];
}

interface ScrollProgressReturn {
  scrollY: MotionValue<number>;
  scrollProgress: MotionValue<number>;
}

/**
 * 스크롤 진행률을 계산하는 커스텀 훅
 * @param config - 스크롤 설정 옵션
 * @returns scrollY와 scrollProgress (0-1 사이 값)
 */
export const useScrollProgress = (config: ScrollProgressConfig = {}): ScrollProgressReturn => {
  // 직접 스크롤 이벤트를 추적하는 MotionValue 생성
  const scrollY = useMotionValue(0);
  const scrollProgress = useMotionValue(0);

  useEffect(() => {
    const updateScrollValues = () => {
      const currentScrollY = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? currentScrollY / maxScroll : 0;
      
      scrollY.set(currentScrollY);
      scrollProgress.set(progress);
    };

    // 초기값 설정
    updateScrollValues();

    // 스크롤 이벤트 리스너 추가
    window.addEventListener('scroll', updateScrollValues, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateScrollValues);
    };
  }, [scrollY, scrollProgress]);

  return {
    scrollY,
    scrollProgress: scrollProgress
  };
};

/**
 * 특정 스크롤 구간에서의 진행률을 계산하는 함수
 * @param scrollY - 스크롤 Y 값
 * @param start - 시작 스크롤 위치
 * @param end - 끝 스크롤 위치
 * @returns 해당 구간에서의 진행률 (0-1)
 */
export const createSectionProgress = (
  scrollY: MotionValue<number>, 
  start: number, 
  end: number
): MotionValue<number> => {
  return useTransform(scrollY, [start, end], [0, 1]);
};
