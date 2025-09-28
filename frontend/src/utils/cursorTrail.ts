const SVGNS = 'http://www.w3.org/2000/svg';
const EASE = 0.95;

// 이미지 import 시도
import pinImage from '../assets/source/pin.png';

// === 색상 설정 (여기서 색상 변경) ===
const TRAIL_COLORS = {
  normal: ['#8B0A1A', '#A0102C', '#B5173E'],  // 채도 높은 어두운 버건디 톤들
  hover: ['#C71F37', '#DC143C', '#E6194B']     // 호버 시 채도 높은 버건디 톤
};

const pointer = {
  x: window.innerWidth / 2,
  y: window.innerHeight / 2
};

let isMoving = false;
let idleTimeout: number | null = null;
let currentStrokeWidth = 15; // 1.5배로 증가
let isHovering = false;
let targetStrokeWidth = 15; // 1.5배로 증가
let isOverText = false;

function updatePointer(event: PointerEvent) {
  // 커서 이미지는 10px 아래로 오프셋 (36px 이미지의 중앙 정렬)
  if (cursorImage) {
    cursorImage.style.left = (event.clientX - 18) + 'px';
    cursorImage.style.top = (event.clientY - 18 + 10) + 'px';
  }

  // 꼬리도 10px 더 아래쪽으로
  pointer.x = event.clientX - 6;
  pointer.y = event.clientY + 0; // 기존 12 + 10

  isMoving = true;
  currentStrokeWidth = 15;

  // 호버 가능한 요소 체크 (더 광범위하게)
  const target = event.target as HTMLElement;
  const clickableSelectors = 'button, a, [role="button"], [onclick], .clickable, [style*="cursor: pointer"]';

  // 버튼이나 클릭 가능한 요소인지 먼저 체크
  const isButton = target?.matches?.(clickableSelectors) ||
                   target?.closest?.(clickableSelectors) !== null;

  const computedStyle = target && window.getComputedStyle(target);
  const cursorStyle = computedStyle?.cursor;

  // 버튼이 아닌 경우에만 텍스트 커서 체크
  if (!isButton) {
    // 텍스트 입력 요소 체크
    const isTextInput = target?.matches?.('input, textarea, [contenteditable="true"]') ||
                        target?.closest?.('input, textarea, [contenteditable="true"]') !== null;

    const hasTextContent = target && target.textContent && target.textContent.trim().length > 0 &&
                           target.children.length === 0; // 자식 요소가 없는 순수 텍스트 요소

    // 텍스트 커서 활성화 (입력 필드 또는 텍스트 위에서만)
    isOverText = isTextInput || hasTextContent || cursorStyle === 'text';
  } else {
    isOverText = false;
  }

  // 호버 효과 (버튼/클릭 가능한 요소에서만, 텍스트 커서와 배타적)
  isHovering = (isButton || cursorStyle === 'pointer') && !isOverText;

  if (idleTimeout !== null) {
    clearTimeout(idleTimeout);
  }

  idleTimeout = window.setTimeout(() => {
    isMoving = false;
  }, 800); // 더 오래 꼬리가 남아있도록
}

function createLine(leader: (prop: string) => number, lineIndex: number = 0, totalLines: number = 1) {
  const line = document.createElementNS(SVGNS, 'line');

  // 인덱스 저장
  line.setAttribute('data-line-index', lineIndex.toString());
  line.setAttribute('data-total-lines', totalLines.toString());

  const get = (gsap as any).getProperty(line);
  const set = (gsap as any).quickSetter(line, 'attr');

  const genModifier = (prop: string) => {
    const pos2 = `${prop}2`;

    return () => {
      const linePos = get(prop);
      const leaderPos = leader(prop);

      const linePosNext = linePos + (leaderPos - linePos) * EASE;

      set({[pos2]: leaderPos - linePosNext});

      return linePosNext;
    }
  };

  (gsap as any).set(line, pointer);

  (gsap as any).to(line, {
    x: '+=1',
    y: '+=1',
    repeat: -1,
    ease: 'linear',
    modifiers: {
      x: genModifier('x'),
      y: genModifier('y')
    }
  });

  return line;
}

function createTrail(color: string, length = 10, trailIndex = 0) {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('data-cursor-trail', 'true');
  svg.setAttribute('data-trail-index', trailIndex.toString());

  let leader = (prop: string) => prop === 'x' ? pointer.x : pointer.y;

  for (let i = 0; i < length; i++) {
    const line = createLine(leader, i, length);

    line.style.stroke = color;
    line.setAttribute('data-original-color', color);

    // 꼬리로 갈수록 opacity 감소 (첫 번째는 100%, 나머지는 30%)
    if (i === 0) {
      line.style.opacity = '1';
    } else {
      line.style.opacity = '0.3';
    }

    svg.appendChild(line);
    leader = (gsap as any).getProperty(line);
  }

  document.body.appendChild(svg);
}

let isDarkBackground = false;
let cursorImage: HTMLImageElement | null = null;

// 배경 밝기 감지 함수
function detectBackgroundBrightness(x: number, y: number) {
  const element = document.elementFromPoint(x, y);
  if (!element) return;

  let el = element as HTMLElement;
  while (el && el !== document.body) {
    const style = window.getComputedStyle(el);
    const bg = style.backgroundColor;

    if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
      // RGB 값 추출
      const matches = bg.match(/\d+/g);
      if (matches && matches.length >= 3) {
        const r = parseInt(matches[0]);
        const g = parseInt(matches[1]);
        const b = parseInt(matches[2]);
        const brightness = (r * 299 + g * 587 + b * 114) / 1000;
        isDarkBackground = brightness < 128;
        return;
      }
    }
    el = el.parentElement as HTMLElement;
  }
}

function animateIdleGrow() {
  // 배경 밝기 감지 (매 프레임)
  detectBackgroundBrightness(pointer.x, pointer.y);

  // 목표 크기 설정
  if (isOverText) {
    // 텍스트 위에서는 세로로 얇은 막대
    targetStrokeWidth = 1.5;
  } else if (isHovering) {
    targetStrokeWidth = 52.5; // 35 * 1.5
  } else {
    targetStrokeWidth = 15; // 10 * 1.5
  }

  // 부드럽게 크기 변경 (lerp)
  currentStrokeWidth += (targetStrokeWidth - currentStrokeWidth) * 0.2;

  const svgs = document.querySelectorAll('svg[data-cursor-trail]');

  svgs.forEach((svg, svgIndex) => {
    const svgEl = svg as SVGElement;
    const lines = svg.querySelectorAll('line');

    lines.forEach((line, lineIndex) => {
      const svgLine = line as SVGLineElement;
      const lineIndexData = parseInt(svgLine.getAttribute('data-line-index') || '0');
      const totalLines = parseInt(svgLine.getAttribute('data-total-lines') || '1');

      // 머리(첫 번째)는 50% 크기로, 나머지는 1/4 크기로
      let adjustedWidth = currentStrokeWidth;
      if (lineIndexData === 0) {
        adjustedWidth = currentStrokeWidth * 0.5; // 헤드 크기 50%로 감소
      } else if (lineIndexData > 0) {
        adjustedWidth = currentStrokeWidth * 0.25;
      }

      const isHead = svgLine.getAttribute('data-is-head') === 'true';

      if (isOverText && lineIndexData === 0) {
        // 텍스트 위에서는 첫 번째 라인을 수직선으로 변경
        const verticalLength = 20;
        svgLine.setAttribute('x2', '0');
        svgLine.setAttribute('y2', verticalLength.toString());
        svgLine.style.strokeWidth = '1.5';
        svgLine.style.strokeLinecap = 'butt';
        svgLine.style.display = 'block';
      } else if (isOverText) {
        // 텍스트 위에서는 나머지 라인 숨김
        svgLine.style.display = 'none';
      } else {
        // 원래 형태로 복구
        svgLine.style.display = 'block';
        if (isHead) {
          // 헤드는 특별한 크기 유지
          if (isHovering) {
            svgLine.style.strokeWidth = '24';
          } else {
            svgLine.style.strokeWidth = '16';
          }
        } else {
          svgLine.style.strokeWidth = adjustedWidth.toString();
        }
        svgLine.style.strokeLinecap = 'round';
      }

      // 색상 설정 (배경 밝기에 따라)
      svgLine.style.transition = 'stroke 0.15s ease';

      let color = '';

      if (isHovering) {
        // 호버 시 색상
        color = TRAIL_COLORS.hover[svgIndex] || TRAIL_COLORS.hover[0];
      } else if (!isMoving) {
        // 정지 시 - 배경에 따라 대비되는 채도 높은 버건디 톤
        color = isDarkBackground ? '#E6194B' : '#8B0A1A'; // 채도 높은 크림슨/진한 버건디
      } else {
        // 움직일 때 - 배경에 따라 색상 조정
        const originalColor = svgLine.getAttribute('data-original-color') || '#000000';
        if (isDarkBackground) {
          // 어두운 배경에서는 채도 높은 밝은 버건디 색상 사용
          if (svgIndex === 0) color = '#E6194B';      // 채도 높은 크림슨
          else if (svgIndex === 1) color = '#DC143C'; // 채도 높은 크림슨 레드
          else color = '#C71F37';                     // 채도 높은 진한 레드
        } else {
          // 밝은 배경에서도 채도 높은 어두운 버건디 색상 사용
          if (svgIndex === 0) color = '#8B0A1A';      // 채도 높은 매우 어두운 버건디
          else if (svgIndex === 1) color = '#A0102C'; // 채도 높은 어두운 버건디
          else color = '#B5173E';                     // 채도 높은 진한 버건디
        }
      }

      svgLine.style.stroke = color;
    });
  });

  requestAnimationFrame(animateIdleGrow);
}

declare const gsap: any;

export function initCursorTrail() {
  console.log('initCursorTrail called');

  // 화면 크기 체크만 (터치스크린 있는 노트북 때문에 터치 체크 제거)
  const isMobile = window.matchMedia('(max-width: 768px)').matches;

  console.log('Is mobile:', isMobile, 'Screen width:', window.innerWidth, 'Touch points:', navigator.maxTouchPoints);

  // 모바일이면 커서 효과 비활성화
  if (isMobile) {
    console.log('Mobile device detected (small screen). Cursor trail disabled.');
    return;
  }

  if (typeof gsap === 'undefined') {
    console.warn('GSAP is not loaded. Cursor trail effect disabled.');
    return;
  }

  console.log('GSAP loaded, initializing cursor trail');

  // 여러 경로로 시도
  const possiblePaths = [
    '/src/assets/source/pin.png',
    './src/assets/source/pin.png',
    '../assets/source/pin.png',
    '/assets/source/pin.png'
  ];

  // 기본 커서 숨기기
  document.body.style.cursor = 'none';

  // 커서 이미지 생성
  cursorImage = document.createElement('img');
  cursorImage.src = pinImage;
  cursorImage.style.cssText = `
    position: fixed;
    width: 36px;
    height: 36px;
    pointer-events: none;
    z-index: 10000;
    user-select: none;
    image-rendering: auto;
    transform: rotate(-30deg);
  `;
  document.body.appendChild(cursorImage);

  console.log('Custom cursor image created as DOM element');

  window.addEventListener('pointerdown', updatePointer);
  window.addEventListener('pointermove', updatePointer);

  // 성능 고려한 트레일 생성 - 총 180개 요소 (6 × 30)
  createTrail(TRAIL_COLORS.normal[1], 30, 0);
  createTrail(TRAIL_COLORS.normal[1], 30, 1);
  createTrail(TRAIL_COLORS.normal[1], 30, 2);
  createTrail(TRAIL_COLORS.normal[1], 30, 3);
  createTrail(TRAIL_COLORS.normal[1], 30, 4);
  createTrail(TRAIL_COLORS.normal[1], 30, 5);

  animateIdleGrow();

  console.log('Cursor trail initialized successfully');

  // 화면 크기 변경 감지
  const mediaQuery = window.matchMedia('(max-width: 768px)');
  mediaQuery.addEventListener('change', (e) => {
    if (e.matches) {
      // 모바일 크기로 변경되면 트레일 제거
      cleanupCursorTrail();
    }
  });
}

export function cleanupCursorTrail() {
  window.removeEventListener('pointerdown', updatePointer);
  window.removeEventListener('pointermove', updatePointer);

  if (idleTimeout !== null) {
    clearTimeout(idleTimeout);
  }

  // 커서 이미지 제거
  if (cursorImage) {
    cursorImage.remove();
    cursorImage = null;
  }

  // 기본 커서 복원 - body와 html 모두에 적용
  document.body.style.cursor = 'auto';
  document.documentElement.style.cursor = 'auto';

  // 모든 요소에서 cursor: none 제거
  const allElements = document.querySelectorAll('*');
  allElements.forEach(el => {
    const element = el as HTMLElement;
    if (element.style.cursor === 'none') {
      element.style.cursor = 'auto';
    }
  });

  const svgs = document.querySelectorAll('svg[data-cursor-trail]');
  svgs.forEach(svg => svg.remove());
}