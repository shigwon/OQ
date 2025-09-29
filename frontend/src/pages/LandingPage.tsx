import React, { useState, useEffect, useRef, useLayoutEffect, useMemo } from "react";
import { useNavigate } from 'react-router-dom';
import { useInView } from 'react-intersection-observer';
import Header from '../components/layout/Header';
import useAuthStore from '../stores/authStore';
import per1 from '../assets/samples/per1.png';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  motion as motionNew,
  useScroll as useScrollNew,
  useSpring,
  useTransform as useTransformNew,
  useMotionValue,
  useVelocity,
  useAnimationFrame
} from 'motion/react';
import chatgptImage202599104155 from '../assets/source/ChatGPT Image 2025년 9월 9일 오전 10_41_55.png';
import hero1 from '../assets/source/hero_2.jpg';
import 옷 from '../assets/source/옷.png';
import 인공지능 from '../assets/source/인공지능.png';
import 추천 from '../assets/source/추천.png';

import rectangle2 from '../assets/source/Rectangle.png';
import rectangle from '../assets/source/Rectangle.png';
import 고민 from '../assets/source/고민.png';
import 선택하는중 from '../assets/source/선택하는중.png';
import 추천받아행복 from '../assets/source/추천받아행복.png';
import Noise from '../components/Noise';

// ScrollVelocity 컴포넌트 인터페이스
interface VelocityMapping {
  input: [number, number];
  output: [number, number];
}

interface VelocityTextProps {
  children: React.ReactNode;
  baseVelocity: number;
  scrollContainerRef?: React.RefObject<HTMLElement>;
  className?: string;
  damping?: number;
  stiffness?: number;
  numCopies?: number;
  velocityMapping?: VelocityMapping;
  parallaxClassName?: string;
  scrollerClassName?: string;
  parallaxStyle?: React.CSSProperties;
  scrollerStyle?: React.CSSProperties;
}

interface ScrollVelocityProps {
  scrollContainerRef?: React.RefObject<HTMLElement>;
  texts: string[];
  velocity?: number;
  className?: string;
  damping?: number;
  stiffness?: number;
  numCopies?: number;
  velocityMapping?: VelocityMapping;
  parallaxClassName?: string;
  scrollerClassName?: string;
  parallaxStyle?: React.CSSProperties;
  scrollerStyle?: React.CSSProperties;
}

function useElementWidth<T extends HTMLElement>(ref: React.RefObject<T | null>): number {
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    function updateWidth() {
      if (ref.current) {
        setWidth(ref.current.offsetWidth);
      }
    }
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [ref]);

  return width;
}

const ScrollVelocity: React.FC<ScrollVelocityProps> = ({
  scrollContainerRef,
  texts = [],
  velocity = 500,
  className = '',
  damping = 50,
  stiffness = 400,
  numCopies = 6,
  velocityMapping = { input: [0, 1000], output: [0, 5] },
  parallaxClassName,
  scrollerClassName,
  parallaxStyle,
  scrollerStyle
}) => {
  function VelocityText({
    children,
    baseVelocity = velocity,
    scrollContainerRef,
    className = '',
    damping,
    stiffness,
    numCopies,
    velocityMapping,
    parallaxClassName,
    scrollerClassName,
    parallaxStyle,
    scrollerStyle
  }: VelocityTextProps) {
    const baseX = useMotionValue(0);
    const scrollOptions = scrollContainerRef ? { container: scrollContainerRef } : {};
    const { scrollY } = useScrollNew(scrollOptions);
    const scrollVelocity = useVelocity(scrollY);
    const smoothVelocity = useSpring(scrollVelocity, {
      damping: damping ?? 50,
      stiffness: stiffness ?? 400
    });
    const velocityFactor = useTransformNew(
      smoothVelocity,
      velocityMapping?.input || [0, 1000],
      velocityMapping?.output || [0, 5],
      { clamp: false }
    );

    const copyRef = useRef<HTMLSpanElement>(null);
    const copyWidth = useElementWidth(copyRef);

    function wrap(min: number, max: number, v: number): number {
      const range = max - min;
      const mod = (((v - min) % range) + range) % range;
      return mod + min;
    }

    const x = useTransformNew(baseX, v => {
      if (copyWidth === 0) return '0px';
      return `${wrap(-copyWidth, 0, v)}px`;
    });

    const directionFactor = useRef<number>(1);
    useAnimationFrame((t, delta) => {
      let moveBy = directionFactor.current * baseVelocity * (delta / 1000);

      if (velocityFactor.get() < 0) {
        directionFactor.current = -1;
      } else if (velocityFactor.get() > 0) {
        directionFactor.current = 1;
      }

      moveBy += directionFactor.current * moveBy * velocityFactor.get();
      baseX.set(baseX.get() + moveBy);
    });

    const spans = [];
    for (let i = 0; i < numCopies!; i++) {
      spans.push(
        <span className={`flex-shrink-0 ${className}`} key={i} ref={i === 0 ? copyRef : null}>
          {children}
        </span>
      );
    }

    return (
      <div className={`${parallaxClassName} relative overflow-hidden`} style={parallaxStyle}>
        <motionNew.div
          className={`${scrollerClassName} flex whitespace-nowrap text-center font-sans text-4xl font-bold tracking-[-0.02em] drop-shadow md:text-[5rem] md:leading-[5rem]`}
          style={{ x, ...scrollerStyle }}
        >
          {spans}
        </motionNew.div>
      </div>
    );
    }

    return (
    <section>
      {texts.map((text: string, index: number) => (
        <VelocityText
              key={index}
          className={className}
          baseVelocity={index % 2 !== 0 ? -velocity : velocity}
          scrollContainerRef={scrollContainerRef}
          damping={damping}
          stiffness={stiffness}
          numCopies={numCopies}
          velocityMapping={velocityMapping}
          parallaxClassName={parallaxClassName}
          scrollerClassName={scrollerClassName}
          parallaxStyle={parallaxStyle}
          scrollerStyle={scrollerStyle}
        >
          {text}
          <span style={{ marginRight: '50px' }}>&nbsp;</span>
        </VelocityText>
      ))}
    </section>
  );
};

export const LandingPage = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (typeof window !== 'undefined') {
        setIsMobile(window.innerWidth <= 768);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Intersection Observer Hooks for sections (testimonial과 OQ Real 섹션용)
  const [testimonialRef, testimonialInView] = useInView({ threshold: 0.3, triggerOnce: true });
  const [card1Ref, card1InView] = useInView({ threshold: 0.3, triggerOnce: true });
  const [card2Ref, card2InView] = useInView({ threshold: 0.3, triggerOnce: true });
  const [card3Ref, card3InView] = useInView({ threshold: 0.3, triggerOnce: true });
  const [oqRealRef, oqRealInView] = useInView({ threshold: 0.5, triggerOnce: true });

  // Animation classes
  const fadeIn = "transition-opacity ease-in duration-1000 opacity-100";
  const fadeOut = "opacity-0";
  const slideInFromLeft = "transition-transform ease-in duration-1000 translate-x-0";
  const slideOutToLeft = "-translate-x-full";
  const slideInFromRight = "transition-transform ease-in duration-1000 translate-x-0";
  const slideOutToRight = "translate-x-full";
  const slideUp = "transition-transform ease-in duration-1000 translate-y-0";
  const slideUpOut = "translate-y-8";
  const scaleIn = "transition-transform ease-in duration-1000 scale-100";
  const scaleOut = "scale-95";

  const heroParallaxStyle = useMemo(() => ({
    height: isMobile ? '140px' : '200px',
    width: '100vw',
    position: 'relative' as const,
    display: 'flex' as const,
    alignItems: 'center' as const,
    marginBottom: isMobile ? '240px' : '600px'
  }), [isMobile]);

  const heroScrollerStyle = useMemo(() => ({
    fontSize: isMobile ? '4rem' : '14rem',
    lineHeight: isMobile ? '4.5rem' : '7rem',
    fontFamily: 'MapoFlowerIsland',
    fontWeight: 'bold' as const,
    color: '#fffaf0',
    letterSpacing: isMobile ? '-0.08rem' : '-0.2rem',
    textTransform: 'uppercase' as const
  }), [isMobile]);

  const heroContainerClass = isMobile
    ? 'relative w-full h-[520px] overflow-hidden'
    : 'relative w-full h-[800px] overflow-hidden';

  const heroOverlayClass = isMobile
    ? 'absolute top-12 left-0 w-full h-full flex items-center justify-center pointer-events-none z-10 px-4'
    : 'absolute top-20 left-0 w-full h-full flex items-center justify-center pointer-events-none z-10';

  const heroRibbonClass = isMobile
    ? 'absolute bottom-12 right-[-200px] -translate-x-1/2 flex justify-center px-4'
    : 'absolute top-[calc(50%-20px)] right-[-360px] -translate-x-1/2 flex justify-center';

  const heroRibbonInnerClass = isMobile
    ? 'bg-[#023534]  px-6 py-3 shadow-xl pointer-events-auto flex items-center justify-center '
    : 'bg-[#023534]  h-30 px-12 py-4 shadow-xl pointer-events-auto flex items-center justify-center';

  const sectionContainerClass = isMobile
    ? 'pt-[160px] pb-[80px] px-4 relative self-stretch w-full flex-[0_0_auto] overflow-hidden'
    : 'pt-[300px] pb-[120px] px-[10px] relative self-stretch w-full flex-[0_0_auto] overflow-hidden';

  const sectionTextWrapperStyle = useMemo(() => ({
    transform: isMobile ? 'translateY(0px)' : 'translateY(20px)'
  }), [isMobile]);

  const firstInfoBoxStyle = useMemo(() => ({
    transform: isMobile ? 'translateY(0px)' : 'translateY(10px)',
    position: 'relative' as const,
    marginLeft: isMobile ? '0px' : '250px',
    width: 'fit-content',
    padding: isMobile ? '8px 16px' : '10px 20px'
  }), [isMobile]);

  const secondInfoBoxStyle = useMemo(() => ({
    transform: isMobile ? 'translateY(0px)' : 'translateY(-20px)',
    position: 'relative' as const,
    marginLeft: isMobile ? '0px' : '550px',
    width: 'fit-content',
    padding: isMobile ? '8px 16px' : '10px 20px'
  }), [isMobile]);

  const thirdInfoBoxStyle = useMemo(() => ({
    transform: isMobile ? 'translateY(0px)' : 'translateY(10px)',
    position: 'relative' as const,
    marginLeft: isMobile ? '0px' : '250px',
    width: 'fit-content',
    padding: isMobile ? '8px 16px' : '10px 20px'
  }), [isMobile]);

  const infoParagraphStyle = useMemo(() => ({
    fontFamily: 'Escoredream',
    color: '#023534',
    fontSize: isMobile ? '1.4rem' : '1.8rem',
    fontWeight: '300',
    margin: 0,
    lineHeight: isMobile ? '1.5' : '1.6',
    textAlign: isMobile ? 'center' as const : 'left' as const
  }), [isMobile]);

  const testimonialHighlightStyle = useMemo(() => ({
    fontSize: isMobile ? '1.1rem' : '2.5rem',
    fontWeight: '300',
    lineHeight: isMobile ? '1.5' : '1.2',
    textAlign: isMobile ? 'center' as const : 'left' as const
  }), [isMobile]);

  const getSectionImageClass = (alignment: 'left' | 'right') => {
    if (isMobile) {
      return 'relative mx-auto mb-8 w-[80vw] max-w-[360px]';
    }
    return alignment === 'left'
      ? 'absolute top-2/3 left-[10px] transform -translate-y-1/2 w-[400px] h-[320px]'
      : 'absolute top-2/3 right-[10px] transform -translate-y-1/2 w-[400px] h-[320px]';
  };

  const scrollStyles = useMemo(() => ({
    parallaxPrimary: {
      height: isMobile ? '60px' : '120px',
      width: '100vw',
      position: 'relative' as const,
      left: isMobile ? '0px' : '-10px'
    },
    parallaxSecondary: {
      height: isMobile ? '55px' : '100px',
      width: '100vw',
      position: 'relative' as const,
      left: isMobile ? '0px' : '-10px',
      top: isMobile ? '0px' : '2px'
    },
    parallaxSecondaryAlt: {
      height: isMobile ? '60px' : '100px',
      width: '100vw',
      position: 'relative' as const,
      left: isMobile ? '0px' : '-10px',
      top: isMobile ? '0px' : '2px'
    },
    scrollerPrimary: {
      fontSize: isMobile ? '3rem' : '7.5rem',
      lineHeight: isMobile ? '3.2rem' : '7rem',
      fontFamily: 'YeogiOttaeJalnanGothic',
      fontWeight: 'normal' as const,
      color: '#fffbeb',
      opacity: 0.8,
      marginRight: '0px'
    },
    scrollerSecondary: (marginRight: string) => ({
      fontSize: isMobile ? '2.7rem' : '6.5rem',
      lineHeight: isMobile ? '2.8rem' : '5.5rem',
      fontFamily: 'YeogiOttaeJalnanGothic',
      fontWeight: 'bold' as const,
      color: '#fffbeb',
      opacity: 0.5,
      marginRight
    })
  }), [isMobile]);

  const oqSectionClass = useMemo(
    () => (isMobile
      ? 'relative w-full h-[600px] bg-green  px-4 flex items-center justify-center'
      : 'relative w-[1280px] h-[821px] bg-green mt-[900px]'),
    [isMobile]
  );

  const oqHeadlineClass = useMemo(
    () => (isMobile
      ? 'absolute top-[140px] left-1/2 -translate-x-1/2 text-5xl leading-[64px] w-full text-center'
      : 'absolute top-[151px] left-1/2 -translate-x-1/2 text-8xl leading-[135.6px]'),
    [isMobile]
  );

  const oqButtonClass = useMemo(
    () => (isMobile
      ? 'absolute top-[100px] left-[calc(50%-10px)] -translate-x-1/2 w-full max-w-[320px] h-[70px] flex bg-amber-50 rounded-[999px] overflow-hidden hover:shadow-lg cursor-pointer group'
      : 'absolute top-[586px] left-[calc(50.00%_-_562px)] w-[1124px] h-[187px] flex bg-amber-50 rounded-[999px] overflow-hidden hover:shadow-lg cursor-pointer group'),
    [isMobile]
  );

  const oqButtonTextClass = useMemo(
    () => (isMobile
      ? "flex items-center justify-center w-full h-full px-6 [font-family:'Inter-Medium',Helvetica] font-medium text-green-950 group-hover:text-amber-100 text-sm tracking-[-0.05px] leading-[1.6] text-center transition-colors duration-500 delay-200"
      : "flex items-center justify-center w-full h-full [font-family:'Inter-Medium',Helvetica] font-medium text-green-950 group-hover:text-amber-100 text-4xl tracking-[-0.18px] leading-[52.2px] whitespace-nowrap transition-colors duration-500 delay-200"),
    [isMobile]
  );

  const handleLogOut = async () => {
    try {
      logout();
      navigate("/login");
    } catch (err) {
      console.error("로그아웃 에러:", err);
    }
  };

  const handleOpenStyleSelector = () => {
    navigate('/main');
  };

  const handleAdminPage = () => {
    navigate('/admin');
  };

    return (
    <div className="flex flex-col min-h-screen items-center relative overflow-hidden" style={{ backgroundColor: '#023534' }}>
      {/* Header Component */}
      <Header 
        onMenuToggle={() => setIsMenuOpen(!isMenuOpen)}
        isMenuOpen={isMenuOpen}
      />

      {/* === 사이드 메뉴 === */}
      {isMenuOpen && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 50
          }}
          onClick={() => setIsMenuOpen(false)}
        >
          <div
            style={{
              position: 'absolute',
              right: 0,
              top: 0,
              height: '100%',
              width: '300px',
              backgroundColor: 'white',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '24px' }}>
              {/* 메뉴 헤더 */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '24px'
              }}>
                <h2 style={{
                  fontSize: '18px',
                  fontWeight: 'bold',
                  margin: 0,
                  color: '#111827',
                  fontFamily: 'YeogiOttaeJalnanGothic, sans-serif'
                }}>메뉴</h2>
                <button
                  onClick={() => setIsMenuOpen(false)}
                  style={{
                    width: '32px',
                    height: '32px',
                    backgroundColor: '#f3f4f6',
                    border: 'none',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: '#374151',
                    fontSize: '16px'
                  }}
                >
                  ✕
                </button>
              </div>

              {/* 프로필 정보 */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                marginBottom: '24px',
                padding: '16px',
                backgroundColor: '#f9fafb',
                borderRadius: '12px'
              }}>
                <img
                  src={user?.modelImg || per1}
                  alt="프로필"
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    objectFit: 'cover'
                  }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = per1;
                  }}
                />
                <div>
                  <p style={{
                    fontWeight: '600',
                    margin: 0,
                    fontSize: '14px',
                    color: '#111827'
                  }}>{user?.nickName || '사용자'}</p>
                  <p style={{
                    fontSize: '12px',
                    color: '#6b7280',
                    margin: 0
                  }}>{user?.email || ''}</p>
                </div>
              </div>

              {/* 메뉴 아이템들 */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  onClick={() => { navigate('/me'); setIsMenuOpen(false); }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    border: 'none',
                    borderRadius: '8px',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '14px',
                    color: '#374151',
                    fontFamily: 'Inter-Medium, sans-serif'
                  }}
                  onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                  onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                >
                  👤 내 프로필
                </button>

                <button
                  onClick={() => { navigate('/main'); setIsMenuOpen(false); }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    border: 'none',
                    borderRadius: '8px',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '14px',
                    color: '#374151',
                    fontFamily: 'Inter-Medium, sans-serif'
                  }}
                  onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                  onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                >
                  🏠 메인 페이지
                </button>

                <button
                  onClick={() => { handleOpenStyleSelector(); setIsMenuOpen(false); }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    border: 'none',
                    borderRadius: '8px',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '14px',
                    color: '#374151',
                    fontFamily: 'Inter-Medium, sans-serif'
                  }}
                  onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                  onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                >
                  🎨 스타일 설정
                </button>

                <button
                  onClick={() => { navigate('/chat'); setIsMenuOpen(false); }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    border: 'none',
                    borderRadius: '8px',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '14px',
                    color: '#374151',
                    fontFamily: 'Inter-Medium, sans-serif'
                  }}
                  onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                  onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                >
                  🤖 AI 스타일 추천
                </button>

                <button
                  onClick={() => { navigate('/community'); setIsMenuOpen(false); }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    border: 'none',
                    borderRadius: '8px',
                    backgroundColor: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    fontSize: '14px',
                    color: '#374151',
                    fontFamily: 'Inter-Medium, sans-serif'
                  }}
                  onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                  onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                >
                  👥 커뮤니티
                </button>

                {user && user.role === 'admin' && (
                  <button
                    onClick={() => { handleAdminPage(); setIsMenuOpen(false); }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px',
                      border: 'none',
                      borderRadius: '8px',
                      backgroundColor: 'transparent',
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontSize: '14px',
                      color: '#dc2626'
                    }}
                    onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#fef2f2'}
                    onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                  >
                    ⚙️ 관리자 페이지
                  </button>
                )}
              </div>

              {/* 로그아웃 버튼 */}
              <div style={{
                marginTop: '32px',
                paddingTop: '16px',
                borderTop: '1px solid #e5e7eb'
              }}>
                <button
                  onClick={() => { handleLogOut(); setIsMenuOpen(false); }}
                  style={{
                    width: '100%',
                    backgroundColor: '#1f2937',
                    color: 'white',
                    padding: '12px',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '500',
                    cursor: 'pointer',
                    fontSize: '14px',
                    fontFamily: 'Helvetica, sans-serif'
                  }}
                >
                  로그아웃
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Noise Effect */}
      <Noise 
        patternRefreshInterval={3}
        patternAlpha={15}
        patternSize={300}
      />
      
      {/* Hero Image */}
      <div className={heroContainerClass}>
        <img
          className="w-full h-full object-cover"
          alt="Hero"
          src={hero1}
          style={{ objectPosition: 'center', opacity: 0.8 }}
        />
        {/* 어두운 오버레이 */}
        <div className="absolute inset-0 bg-black bg-opacity-20 opacity-30"></div>
        
        {/* Hero 텍스트 오버레이 */}
        <div className={heroOverlayClass}>
          <div className="w-full overflow-hidden">
            <ScrollVelocity
              texts={["Curation Service For us OQ"]}
              velocity={isMobile ? 50 : 50}
              className="text-amber-50"
              numCopies={isMobile ? 6 : 4}
              parallaxStyle={heroParallaxStyle}
              scrollerStyle={heroScrollerStyle}
            />
          </div>
        </div>
        <div className={heroRibbonClass}>
          <div className={heroRibbonInnerClass}>
            <p className={`${isMobile ? 'text-lg' : 'text-4xl'} font-semibold tracking-[0.3em] uppercase text-amber-50 text-center`}>
              Service For Only You
            </p>
          </div>
        </div>
        
            </div>

      <div className="flex-[0_0_auto] flex flex-col items-center justify-center relative self-stretch w-full">
        {/* 첫 번째 섹션 */}
        <div className={sectionContainerClass}>
          {/* 이미지를 절대 위치로 배치 */}
          <div className={`${getSectionImageClass('right')} flex-shrink-0 z-10 ${isMobile ? '' : 'h-[320px]'}`}>
            <img
              className={`${isMobile ? 'w-full h-auto' : 'w-full h-full'} object-cover rounded-3xl shadow-lg`}
              alt="고민"
              src={고민}
            />
        </div>

           {/* 전체 화면 너비를 사용하는 텍스트 */}
           <div className="flex flex-col justify-center gap-0 relative w-full" style={sectionTextWrapperStyle}>
             {/* 무한 흐르는 텍스트 - 전체 너비 */}
              <ScrollVelocity 
               texts={["Step1. 당신의 스타일을 알려주세요!"]}
               velocity={100}
               className=""
               numCopies={5}
              parallaxStyle={scrollStyles.parallaxPrimary}
                scrollerStyle={scrollStyles.scrollerPrimary}
             />
             <ScrollVelocity
               texts={["Step1. 당신의 스타일을 알려주세요!"]}
               velocity={-100}
               className=""
               numCopies={5}
              parallaxStyle={scrollStyles.parallaxSecondary}
                scrollerStyle={scrollStyles.scrollerSecondary(isMobile ? '20px' : '50px')}
             />
             {/* <ScrollVelocity
               texts={["Step1. 당신의 스타일을 알려주세요!"]}
               velocity={30}
               className=""
               numCopies={5}
               parallaxStyle={{ height: '85px', width: '100vw', position: 'relative', left: '-10px', top: '4px' }}
                 scrollerStyle={{ 
                   fontSize: '5.5rem', 
                   lineHeight: '5rem',
                   fontFamily: 'YeogiOttaeJalnanGothic',
                   fontWeight: 'bold',
                   color: '#ffffff',
                   opacity: 0.2,
                   marginRight: '50px'
                 }}
             /> */}
              {/* 사각형 박스 안에 텍스트 */}
              <div className="flex bg-lime-200 rounded-[10px] shadow-lg mx-auto md:mx-0" style={firstInfoBoxStyle}>
                <p className="text-lg" style={infoParagraphStyle}>
                  텍스트 프롬프트, 이미지로<br />
                    당신이 원하는 스타일을 자유롭게 입력해 주세요.
                </p>
              </div>
          </div>
            </div>

        {/* 두 번째 섹션 */}
        <div className={sectionContainerClass}>
          {/* 이미지를 절대 위치로 배치 (좌측) */}
          <div className={`${getSectionImageClass('left')} flex-shrink-0 z-10 ${isMobile ? '' : 'h-[320px]'}`}>
            <img
              className={`${isMobile ? 'w-full h-auto' : 'w-full h-full'} object-cover rounded-3xl shadow-lg`}
              alt="선택하는중"
              src={선택하는중}
            />
          </div>

          {/* 전체 화면 너비를 사용하는 텍스트 */}
          <div className="flex flex-col justify-center gap-0 relative w-full" style={sectionTextWrapperStyle}>
            {/* 무한 흐르는 텍스트 - 전체 너비 */}
              <ScrollVelocity 
               texts={["Step 2. AI가 의도를 분석합니다."]}
               velocity={100}
               className=""
               numCopies={5}
              parallaxStyle={scrollStyles.parallaxPrimary}
                scrollerStyle={scrollStyles.scrollerPrimary}
             />
             <ScrollVelocity
               texts={["Step 2. AI가 의도를 분석합니다."]}
               velocity={-100}
               className=""
               numCopies={5}
              parallaxStyle={scrollStyles.parallaxSecondary}
                scrollerStyle={scrollStyles.scrollerSecondary(isMobile ? '20px' : '50px')}
             />
             {/* <ScrollVelocity
               texts={["Step 2. AI가 의도를 분석합니다."]}
               velocity={30}
               className=""
               numCopies={5}
               parallaxStyle={{ height: '85px', width: '100vw', position: 'relative', left: '-10px', top: '4px' }}
                 scrollerStyle={{ 
                   fontSize: '5.5rem', 
                   lineHeight: '5rem',
                   fontFamily: 'YeogiOttaeJalnanGothic',
                    fontWeight: 'bold',
                   color: '#ffffff',
                   opacity: 0.2,
                   marginRight: '50px'
                 }}
             /> */}
              {/* 사각형 박스 안에 텍스트 */}
              <div className="flex bg-lime-200 rounded-[10px] shadow-lg mx-auto md:mx-0" style={secondInfoBoxStyle}>
                <p className="text-lg" style={infoParagraphStyle}>
                  AI 에이전트가 TPO, 날씨, 스타일, 컬러 등 다양한 요소를<br />
                  종합적으로 분석하여 당신의 의도를 정확히 파악합니다.
                  </p>
                </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center relative self-stretch w-full">
        {/* 세 번째 섹션 */}
        <div className={sectionContainerClass}>
          {/* 이미지를 절대 위치로 배치 (우측) */}
          <div className={`${getSectionImageClass('right')} flex-shrink-0 z-10 ${isMobile ? '' : 'h-[320px]'}`}>
            <img
              className={`${isMobile ? 'w-full h-auto' : 'w-full h-full'} object-cover rounded-3xl shadow-lg`}
              alt="추천받아행복"
              src={추천받아행복}
            />
            </div>

          {/* 전체 화면 너비를 사용하는 텍스트 */}
          <div className="flex flex-col justify-center gap-0 relative w-full" style={sectionTextWrapperStyle}>
            {/* 무한 흐르는 텍스트 - 전체 너비 */}
              <ScrollVelocity 
               texts={["Step 3. 최적의 코디를 추천합니다."]}
               velocity={100}
               className=""
               numCopies={5}
               parallaxStyle={scrollStyles.parallaxPrimary}
                scrollerStyle={scrollStyles.scrollerPrimary}
             />
             <ScrollVelocity
               texts={["Step 3. 최적의 코디를 추천합니다."]}
               velocity={-100}
               className=""
               numCopies={5}
               parallaxStyle={scrollStyles.parallaxSecondaryAlt}
                scrollerStyle={scrollStyles.scrollerSecondary(isMobile ? '24px' : '50px')}
             />
             {/* <ScrollVelocity
               texts={["Step 3. 최적의 코디를 추천합니다."]}
               velocity={30}
               className=""
               numCopies={5}
               parallaxStyle={{ height: '85px', width: '100vw', position: 'relative', left: '-10px', top: '4px' }}
                 scrollerStyle={{ 
                   fontSize: '5.5rem', 
                   lineHeight: '5rem',
                   fontFamily: 'YeogiOttaeJalnanGothic',
                   fontWeight: 'bold',
                   color: '#ffffff',
                   opacity: 0.2,
                   marginRight: '50px'
                 }}
             /> */}
              {/* 사각형 박스 안에 텍스트 */}
              <div className="flex bg-lime-200 rounded-[10px] shadow-lg mx-auto md:mx-0" style={thirdInfoBoxStyle}>
                <p className="text-lg" style={infoParagraphStyle}>
                  분석된 정보를 바탕으로 당신에게 가장 잘 어울리는<br />
                  코디를 즉시 생성하고 제안해 드립니다.
                </p>
              </div>
            </div>
        </div>

        {/* Testimonial Section */}
        <div
          ref={testimonialRef}
          className={`flex flex-col ${isMobile ? 'w-full px-4' : 'w-[1680px] px-16'} ${isMobile ? 'items-center' : 'items-start'} gap-12 py-12 relative
            ${testimonialInView ? fadeIn : fadeOut}
          `}
          style={{ marginBottom: '100px' }}
        >
          <header className={`flex flex-col ${isMobile ? 'items-center text-center' : 'items-start'} gap-8 mt-[50px] mb-[50px] relative self-stretch w-full flex-[0_0_auto] bg-transparent`}>
            <div className={`mt-[-1.00px] [font-family:'Inter-Bold',Helvetica] font-bold text-amber-50 opacity-90 ${isMobile ? 'text-3xl leading-[38px]' : 'text-5xl leading-[57.6px]'} tracking-[-0.96px] relative flex items-center justify-center self-stretch`}>
              당신의 Style에 도움을 줄 수 있는
            </div>

            <div className={`[font-family:'Inter-Medium',Helvetica] font-medium text-[#daa520] ${isMobile ? 'text-lg leading-[26px]' : 'text-xl leading-[29px]'} tracking-[-0.10px] relative flex items-center justify-center self-stretch`}>
              저희만의 장점 3가지를 알려드릴게요!
          </div>
          </header>

          <div className={`flex flex-col ${isMobile ? 'items-center gap-12 px-0' : 'items-start gap-30 px-8'} py-0 relative self-stretch w-full flex-[0_0_auto]`}>
            <div className={`flex ${isMobile ? 'flex-col items-center gap-6' : 'flex-row items-start gap-12'} w-full`}>
              {/* Card 1 */}
              <div
                ref={card1Ref}
                className={`flex flex-col ${isMobile ? 'w-full max-w-[320px] h-[260px] p-6' : 'max-w-[388px] w-[336px] h-[280px] p-8'} items-center justify-between relative bg-amber-50 rounded-2xl overflow-hidden border border-solid border-[#0000001a] shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300
                  ${card1InView ? `${fadeIn} ${scaleIn}` : `${fadeOut} ${scaleOut}`}
                `}
              >
                <div className={`flex items-center ${isMobile ? 'gap-3' : 'gap-4'}`}>
                  <img
                    className={`${isMobile ? 'w-32 h-24' : 'w-32 h-32'} aspect-[1] object-cover transition-transform duration-500 hover:rotate-3
                      ${card1InView ? 'rotate-0' : 'rotate-12'}
                    `}
                    alt="Image"
                    src={추천}
                  />

                  
                </div>
                <p className={`text-center [font-family:'Inter-Medium',Helvetica] font-medium text-black opacity-80 ${isMobile ? 'text-xl' : 'text-2xl'} tracking-[-0.09px] leading-[1.4]`}>
                  사용자
                  <br />맞춤형 추천
                </p>

                
              </div>
              <p
                className={`text-lime-200 opacity-90 ${isMobile ? 'text-center mt-3' : 'justify-center items-center ml-[50px] mt-[60px]'}`}
                style={testimonialHighlightStyle}
              >
                단순 필터링을 넘어,
                <br />고객의 스타일 취향과 신체 정보를 종합 분석해
                <br />가장 적합한 코디를 찾아 제시합니다.
              </p>
            </div>

            {/* Card 2 */}
            <div className={`flex ${isMobile ? 'flex-col items-center gap-6' : 'flex-row items-start gap-12'} w-full`}>
              <div
                ref={card2Ref}
                className={`flex flex-col ${isMobile ? 'w-full max-w-[320px] h-[260px] p-6' : 'max-w-[388px] w-[336px] h-[280px] p-8'} items-center justify-between relative bg-amber-50 rounded-2xl overflow-hidden border border-solid border-[#0000001a] shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300
                  ${card2InView ? `${fadeIn} ${scaleIn}` : `${fadeOut} ${scaleOut}`}
                `}
              >
                <div className={`flex items-center ${isMobile ? 'gap-3' : 'gap-6'}`}>
                  <img
                    className={`${isMobile ? 'w-32 h-24' : 'w-32 h-32'} aspect-[1] object-cover transition-transform duration-500 hover:rotate-3
                      ${card2InView ? 'rotate-0' : 'rotate-12'}
                    `}
                    alt="Image"
                    src={인공지능}
                  />

                  
                </div>
                <p className={`text-center [font-family:'Inter-Medium',Helvetica] font-medium text-black opacity-80 ${isMobile ? 'text-xl' : 'text-2xl'} tracking-[-0.09px] leading-[1.4]`}>
                  Agent를 통한 대화
                  <br />다중 컨텍스트 분석
                </p>
              </div>
              <p
                className={`text-lime-200 opacity-90 ${isMobile ? 'text-center mt-6' : 'justify-center items-center ml-[50px] mt-[60px]'}`}
                style={testimonialHighlightStyle}
              >
                챗봇이 아닌 전문 Agent와 대화하며  
                <br />복잡한 취향, 상황 등 다중 맥락을 파악하여
                <br />인간적인 추천을 받습니다.
              </p>
            </div>

            {/* Card 3 */}
            <div className={`flex ${isMobile ? 'flex-col items-center gap-6' : 'flex-row items-start gap-12'} w-full`}>
              <div
                ref={card3Ref}
                className={`flex flex-col ${isMobile ? 'w-full max-w-[320px] h-[260px] p-6' : 'max-w-[388px] w-[336px] h-[280px] p-8'} items-center justify-between relative bg-amber-50 rounded-2xl overflow-hidden border border-solid border-[#0000001a] shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300
                  ${card3InView ? `${fadeIn} ${scaleIn}` : `${fadeOut} ${scaleOut}`}
                `}
              >
                <div className={`flex items-center ${isMobile ? 'gap-3' : 'gap-6'}`}>
                  <img
                    className={`${isMobile ? 'w-32 h-24' : 'w-32 h-32'} aspect-[1] object-cover transition-transform duration-500 hover:rotate-3
                      ${card3InView ? 'rotate-0' : 'rotate-12'}
                    `}
                    alt="Image"
                    src={옷 }
                  />

                  
                </div>
                <p className={`text-center [font-family:'Inter-Medium',Helvetica] font-medium text-black opacity-80 ${isMobile ? 'text-xl' : 'text-2xl'} tracking-[-0.09px] leading-[1.4]`}>
                  온라인에서의
                  <br />피팅 경험
                </p>
              </div>
              <p
                className={`text-lime-200 opacity-90 ${isMobile ? 'text-center mt-6' : 'justify-center items-center ml-[50px] mt-[60px]'}`}
                style={testimonialHighlightStyle}
              >
                AI 피팅 기술로 실제 옷을 입어보고 
                <br />체형에 맞는 핏을 가상으로 확인하며
                <br />이전에 없는 피팅을 경험하세요.
              </p>
            </div>
          </div>
            </div>
          </div>

      {/* OQ is Real Section */}
      <div className={oqSectionClass}>
        <div
          ref={oqRealRef}
          className={`h-[186px] flex items-center justify-center text-amber-50 text-center transition-all duration-1000 ${oqHeadlineClass}
            ${oqRealInView ? 'opacity-100 transform scale-100 text-center' : 'opacity-0 transform scale-95'}
          `}
              style={{
            fontFamily: 'ReperipointOblique',
            fontWeight: '200'
          }}
        >
          THE CODE <br />
          MEETS<br />
          FASHION
          
        </div>

            <button
          onClick={() => navigate('/login')}
          className={oqButtonClass}
          style={{ position: 'relative', isolation: 'isolate' }}
          >
            {/* 물이 차오르는 효과를 위한 배경 레이어 */}
            <div 
              className="absolute bg-green-950 rounded-[999px] transition-transform duration-700 ease-out water-fill-layer"
              style={{
                top: '-4px',
                left: '-4px',
                right: '-4px',
                bottom: '-4px',
                zIndex: 1,
                WebkitTransform: 'translateZ(0) translateY(100%)',
                transform: 'translateZ(0) translateY(100%)',
                willChange: 'transform',
                backfaceVisibility: 'hidden'
              }}
            />
            <style >{`
              .group:hover .water-fill-layer {
                -webkit-transform: translateZ(0) translateY(0%) !important;
                transform: translateZ(0) translateY(0%) !important;
              }
            `}</style>
          
          <p 
            className={oqButtonTextClass}
            style={{ position: 'relative', zIndex: 2 }}
          >
            궁금하지 않나요? OQ 이후 당신의 모습이?
          </p>
            </button>

        {/* <div className="absolute top-[436px] left-[825px] w-[213px] h-[18px] flex gap-[41px]">
          <div className="w-[18px] h-[18px] bg-amber-50 rounded-[9px] border border-solid border-[#33302e91]" />

          <div className="w-[18px] h-[18px] bg-amber-50 rounded-[9px] border border-solid border-[#33302e91]" />

          <div className="w-[18px] h-[18px] bg-amber-50 rounded-[9px] border border-solid border-[#33302e91]" />

          <div className="w-[18px] h-[18px] bg-amber-50 rounded-[9px] border border-solid border-[#33302e91]" />
        </div> */}

        
          </div>
        </div>
  );
}



export default LandingPage;

