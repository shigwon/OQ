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

function updatePointer(event: PointerEvent) {
  pointer.x = event.clientX;
  pointer.y = event.clientY;

  isMoving = true;
  currentStrokeWidth = 10;

  // 호버 가능한 요소 체크 (더 광범위하게)
  const target = event.target as HTMLElement;
  const clickableSelectors = 'button, a, input, textarea, select, [role="button"], [onclick], .clickable, [style*="cursor: pointer"]';

  // 부모 요소도 체크
  isHovering = target?.matches?.(clickableSelectors) ||
               target?.closest?.(clickableSelectors) !== null ||
               (target && window.getComputedStyle(target).cursor === 'pointer');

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
  if (isHovering) {
    targetStrokeWidth = 35;
  } else {
    targetStrokeWidth = 10;
  }

  // 부드럽게 크기 변경 (lerp)
  currentStrokeWidth += (targetStrokeWidth - currentStrokeWidth) * 0.1;

  const svgs = document.querySelectorAll('svg[data-cursor-trail]');

  svgs.forEach((svg, svgIndex) => {
    const lines = svg.querySelectorAll('line');

    lines.forEach((line) => {
      const svgLine = line as SVGLineElement;
      svgLine.style.strokeWidth = currentStrokeWidth.toString();
      svgLine.style.strokeLinecap = 'round';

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
  if (typeof gsap === 'undefined') {
    console.warn('GSAP is not loaded. Cursor trail effect disabled.');
    return;
  }

  window.addEventListener('pointerdown', updatePointer);
  window.addEventListener('pointermove', updatePointer);

  createTrail(TRAIL_COLORS.normal[0], 30, 0);
  createTrail(TRAIL_COLORS.normal[1], 20, 1);
  createTrail(TRAIL_COLORS.normal[2], 10, 2);

  animateIdleGrow();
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