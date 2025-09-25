const SVGNS = 'http://www.w3.org/2000/svg';
const EASE = 0.8;

// === 색상 설정 (여기서 색상 변경) ===
const TRAIL_COLORS = {
  normal: ['#EBE8DB', '#D76C82', '#B03052'],  // 기본 색상
  hover: ['#EBE8DB', '#D76C82', '#B03052']     // 호버 시 색상 (기본과 동일)
};

const pointer = {
  x: window.innerWidth / 2,
  y: window.innerHeight / 2
};

let isMoving = false;
let idleTimeout: number | null = null;
let currentStrokeWidth = 10;
let isHovering = false;
let targetStrokeWidth = 10;
let isOverText = false;

function updatePointer(event: PointerEvent) {
  pointer.x = event.clientX;
  pointer.y = event.clientY;

  isMoving = true;
  currentStrokeWidth = 10;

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
  }, 50);
}

function createLine(leader: (prop: string) => number) {
  const line = document.createElementNS(SVGNS, 'line');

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
    const line = createLine(leader);

    line.style.stroke = color;
    line.setAttribute('data-original-color', color);
    svg.appendChild(line);

    leader = (gsap as any).getProperty(line);
  }

  document.body.appendChild(svg);
}

function animateIdleGrow() {
  // 목표 크기 설정
  if (isOverText) {
    // 텍스트 위에서는 세로로 얇은 막대
    targetStrokeWidth = 1.5;
  } else if (isHovering) {
    targetStrokeWidth = 35;
  } else {
    targetStrokeWidth = 10;
  }

  // 부드럽게 크기 변경 (lerp)
  currentStrokeWidth += (targetStrokeWidth - currentStrokeWidth) * 0.1;

  const svgs = document.querySelectorAll('svg[data-cursor-trail]');

  svgs.forEach((svg, svgIndex) => {
    const svgEl = svg as SVGElement;
    const lines = svg.querySelectorAll('line');

    lines.forEach((line, lineIndex) => {
      const svgLine = line as SVGLineElement;

      if (isOverText) {
        // 텍스트 위에서는 수직선 형태로 변경
        const x1 = parseFloat(svgLine.getAttribute('x1') || '0');
        const y1 = parseFloat(svgLine.getAttribute('y1') || '0');

        // 수직선으로 변경 (길이 20px)
        const verticalLength = 20;
        svgLine.setAttribute('x2', '0');
        svgLine.setAttribute('y2', verticalLength.toString());

        svgLine.style.strokeWidth = '1.5';
        svgLine.style.strokeLinecap = 'butt';
      } else {
        // 원래 형태로 복구 - x2, y2를 GSAP가 다시 제어하도록 함
        svgLine.style.strokeWidth = currentStrokeWidth.toString();
        svgLine.style.strokeLinecap = 'round';
        // x2, y2는 GSAP 애니메이션이 자동으로 관리
      }

      // 색상 변경 우선순위: 호버 > 정지(검정색) > 기본
      svgLine.style.transition = 'stroke 0.15s ease';

      if (isHovering) {
        const hoverColor = TRAIL_COLORS.hover[svgIndex] || TRAIL_COLORS.hover[0];
        svgLine.style.stroke = hoverColor;
      } else if (!isMoving) {
        svgLine.style.stroke = '#000000';
      } else {
        const originalColor = svgLine.getAttribute('data-original-color') || '#000000';
        svgLine.style.stroke = originalColor;
      }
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

  window.addEventListener('pointerdown', updatePointer);
  window.addEventListener('pointermove', updatePointer);

  createTrail(TRAIL_COLORS.normal[0], 30, 0);
  createTrail(TRAIL_COLORS.normal[1], 20, 1);
  createTrail(TRAIL_COLORS.normal[2], 10, 2);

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

  const svgs = document.querySelectorAll('svg[data-cursor-trail]');
  svgs.forEach(svg => svg.remove());
}