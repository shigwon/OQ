import { useState, useEffect } from 'react';

interface ViewportDimensions {
  width: number;
  height: number;
  vh: number; // 1vh in pixels
  vw: number; // 1vw in pixels
}

/**
 * 뷰포트 높이와 너비를 실시간으로 추적하는 커스텀 훅
 * @returns 뷰포트 차원 정보
 */
export const useViewportHeight = (): ViewportDimensions => {
  const [dimensions, setDimensions] = useState<ViewportDimensions>({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
    vh: typeof window !== 'undefined' ? window.innerHeight / 100 : 0,
    vw: typeof window !== 'undefined' ? window.innerWidth / 100 : 0,
  });

  useEffect(() => {
    const updateDimensions = () => {
      setDimensions({
        width: window.innerWidth,
        height: window.innerHeight,
        vh: window.innerHeight / 100,
        vw: window.innerWidth / 100,
      });
    };

    window.addEventListener('resize', updateDimensions);
    window.addEventListener('orientationchange', updateDimensions);

    // 초기값 설정
    updateDimensions();

    return () => {
      window.removeEventListener('resize', updateDimensions);
      window.removeEventListener('orientationchange', updateDimensions);
    };
  }, []);

  return dimensions;
};

/**
 * 스크롤 기반 섹션 높이를 계산하는 유틸리티 함수
 * @param sectionCount - 섹션 개수
 * @param viewportHeight - 뷰포트 높이
 * @param multiplier - 각 섹션의 높이 배수 (기본값: 1)
 * @returns 각 섹션의 스크롤 위치 배열
 */
export const calculateSectionScrollPositions = (
  sectionCount: number,
  viewportHeight: number,
  multiplier: number = 1
): number[] => {
  const sectionHeight = viewportHeight * multiplier;
  return Array.from({ length: sectionCount }, (_, index) => index * sectionHeight);
};

/**
 * 반응형 폰트 크기를 계산하는 함수
 * @param baseSize - 기본 폰트 크기 (px)
 * @param viewportWidth - 뷰포트 너비
 * @param minSize - 최소 폰트 크기 (px)
 * @param maxSize - 최대 폰트 크기 (px)
 * @returns 계산된 폰트 크기
 */
export const calculateResponsiveFontSize = (
  baseSize: number,
  viewportWidth: number,
  minSize: number = baseSize * 0.8,
  maxSize: number = baseSize * 1.2
): number => {
  const scaleFactor = viewportWidth / 1920; // 1920px을 기준으로 스케일링
  const calculatedSize = baseSize * scaleFactor;
  
  return Math.min(Math.max(calculatedSize, minSize), maxSize);
};

