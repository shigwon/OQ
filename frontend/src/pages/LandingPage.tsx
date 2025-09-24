import React, { useState, useEffect, useRef, useLayoutEffect } from "react";
import { useNavigate } from 'react-router-dom';
import { useInView } from 'react-intersection-observer';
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
import image2 from '../assets/source/Image2.png';
import image3 from '../assets/source/Image3.png';
import image4 from '../assets/source/Image4.png';
import image from '../assets/source/Image2.png';
import image5 from '../assets/source/Image5.png';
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

    return (
    <div className="flex flex-col min-h-screen items-center relative overflow-hidden" style={{ backgroundColor: '#023534' }}>
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-transparent">
        <div className="flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
          {/* Logo */}
          <div className="header__logo-wrap">
            <a href="/" className="header__logo flex items-center" style={{ fontFamily: 'MapoFlowerIsland' }}>
              
              <span className="text-white text-2xl font-bold">OQ</span>
            </a>
          </div>

          {/* Navigation */}
          <div className="header__right">
            <nav className="header__nav">
              {/* Audio Control Button (DFY style) */}
              

              {/* Navigation Links */}
              <ul className="flex space-x-8">
                <li className="header__nav-item">
                  <a 
                    href="/main" 
                    className="header__nav-lnk text-white hover:text-gray-300 transition-colors duration-300 font-medium tracking-wider"
                    style={{ fontFamily: 'YeogiOttaeJalnanGothic' }}
                  >
                    MAIN
                  </a>
                </li>
                <li className="header__nav-item">
                  <a 
                    href="/services" 
                    className="header__nav-lnk text-white hover:text-gray-300 transition-colors duration-300 font-medium tracking-wider"
                    style={{ fontFamily: 'YeogiOttaeJalnanGothic' }}
                  >
                    SERVICES
                  </a>
                </li>
                <li className="header__nav-item">
                  <a 
                    href="/about" 
                    className="header__nav-lnk text-white hover:text-gray-300 transition-colors duration-300 font-medium tracking-wider"
                    style={{ fontFamily: 'YeogiOttaeJalnanGothic' }}
                  >
                    ABOUT
                  </a>
                </li>
                  <li className="header__nav-item transform translate-y-[-10px] ">
                    <button 
                      onClick={() => navigate('/login')}
                      className="header__nav-lnk text-white hover:text-black transition-all duration-300 font-medium tracking-wider border border-white px-4 py-2 rounded-full hover:bg-white"
                      style={{ fontFamily: 'YeogiOttaeJalnanGothic' }}
                    >
                    LOGIN
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </header>

      {/* Noise Effect */}
      <Noise 
        patternRefreshInterval={3}
        patternAlpha={15}
        patternSize={300}
      />
      
      {/* Hero Image */}
      <div className="relative w-full h-[800px] overflow-hidden">
        <img
          className="w-full h-full object-cover"
          alt="Hero"
          src={hero1}
          style={{ objectPosition: 'center', opacity: 0.8 }}
        />
        {/* 어두운 오버레이 */}
        <div className="absolute inset-0 bg-black bg-opacity-20 opacity-30"></div>
        
        {/* Hero 텍스트 오버레이 */}
        <div className="absolute top-20 left-0 w-full  h-full flex items-center justify-center pointer-events-none z-10">
          <div className="w-full overflow-hidden">
            <ScrollVelocity
              texts={["Curation Service For us OQ"]}
              velocity={50}
                className="text-orange-50"
              numCopies={4}
              parallaxStyle={{ 
                height: '200px', 
                width: '100vw', 
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                marginBottom: '600px'
              }}
              scrollerStyle={{ 
                fontSize: '14rem', 
                lineHeight: '7rem',
                fontFamily: 'MapoFlowerIsland',
                fontWeight: 'bold',
                color: '#fffaf0',
                letterSpacing: '-0.2rem',
                textTransform: 'uppercase',
                
              }}
            />
          </div>
        </div>
      </div>

      <div className="flex-[0_0_auto] flex flex-col items-center justify-center relative self-stretch w-full">
        {/* 첫 번째 섹션 */}
        <div className="pt-[300px] pb-[120px] px-[10px] relative self-stretch w-full flex-[0_0_auto] overflow-hidden">
          {/* 이미지를 절대 위치로 배치 */}
          <div className="absolute top-2/3 right-[10px] transform -translate-y-1/2 w-[400px] h-[320px]  flex-shrink-0 z-10">
            <img
              className="w-full h-full object-cover rounded-3xl shadow-lg"
              alt="고민"
              src={고민}
            />
          </div>
          
           {/* 전체 화면 너비를 사용하는 텍스트 */}
           <div className="flex flex-col justify-center gap-0 relative w-full" style={{
             transform: 'translateY(20px)'
           }}>
             {/* 무한 흐르는 텍스트 - 전체 너비 */}
              <ScrollVelocity 
               texts={["Step1. 당신의 스타일을 알려주세요!"]}
               velocity={20}
               className=""
               numCopies={5}
               parallaxStyle={{ height: '120px', width: '100vw', position: 'relative', left: '-10px' }}
                 scrollerStyle={{ 
                   fontSize: '7.5rem', 
                   lineHeight: '7rem',
                   fontFamily: 'YeogiOttaeJalnanGothic',
                   fontWeight: 'normal',
                   color: '#fffbeb',
                   opacity: 0.8,
                   marginRight: '0px'
                 }}
             />
             <ScrollVelocity
               texts={["Step1. 당신의 스타일을 알려주세요!"]}
               velocity={-25}
               className=""
               numCopies={5}
               parallaxStyle={{ height: '100px', width: '100vw', position: 'relative', left: '-10px', top: '2px' }}
                 scrollerStyle={{ 
                   fontSize: '6.5rem', 
                   lineHeight: '5.5rem',
                   fontFamily: 'YeogiOttaeJalnanGothic',
                   fontWeight: 'bold',
                   color: '#fffbeb',
                   opacity: 0.5,
                   marginRight: '50px'
                 }}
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
              <div className="flex bg-lime-200 rounded-[10px]  shadow-lg" style={{
                transform: 'translateY(10px)',
                position: 'relative',
                marginLeft: '250px',
                width: 'fit-content',
                padding: '10px 20px'
              }}>
                <p className="text-lg" style={{
                  fontFamily: 'Escoredream',
                  color: '#023534',
                  fontSize: '1.8rem',
                  fontWeight: '300',
                  margin: 0,
                  lineHeight: '1.6'
                }}>
                  텍스트 프롬프트, 이미지, 혹은 음성으로<br />
                    당신이 원하는 스타일을 자유롭게 입력해 주세요.
                </p>
              </div>
          </div>
        </div>

        {/* 두 번째 섹션 */}
        <div className="pt-[300px] pb-[120px] px-[10px] relative self-stretch w-full flex-[0_0_auto] overflow-hidden">
          {/* 이미지를 절대 위치로 배치 (좌측) */}
          <div className="absolute top-2/3 left-[10px] transform -translate-y-1/2 w-[400px] h-[320px] flex-shrink-0 z-10">
            <img
              className="w-full h-full object-cover rounded-3xl shadow-lg"
              alt="선택하는중"
              src={선택하는중}
            />
          </div>
          
          {/* 전체 화면 너비를 사용하는 텍스트 */}
          <div className="flex flex-col justify-center gap-0 relative w-full" style={{
            transform: 'translateY(20px)'
          }}>
            {/* 무한 흐르는 텍스트 - 전체 너비 */}
              <ScrollVelocity 
               texts={["Step 2. AI가 의도를 분석합니다."]}
               velocity={20}
               className=""
               numCopies={5}
               parallaxStyle={{ height: '120px', width: '100vw', position: 'relative', left: '-10px' }}
                 scrollerStyle={{ 
                   fontSize: '7.5rem', 
                   lineHeight: '7rem',
                   fontFamily: 'YeogiOttaeJalnanGothic',
                   fontWeight: 'normal',
                   color: '#fffbeb',
                   opacity: 0.8,
                   marginRight: '0px'
                 }}
             />
             <ScrollVelocity
               texts={["Step 2. AI가 의도를 분석합니다."]}
               velocity={-25}
               className=""
               numCopies={5}
               parallaxStyle={{ height: '100px', width: '100vw', position: 'relative', left: '-10px', top: '2px' }}
                 scrollerStyle={{ 
                   fontSize: '6.5rem', 
                   lineHeight: '5.5rem',
                   fontFamily: 'YeogiOttaeJalnanGothic',
                   fontWeight: 'bold',
                   color: '#fffbeb',
                   opacity: 0.5,
                   marginRight: '50px'
                 }}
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
              <div className="flex bg-lime-200 rounded-[10px]  shadow-lg" style={{
                transform: 'translateY(-20px)',
                position: 'relative',
                marginLeft: '550px',
                width: 'fit-content',
                padding: '10px 20px'
              }}>
                <p className="text-lg" style={{
                  fontFamily: 'Escoredream',
                  color: '#023534',
                  fontSize: '1.8rem',
                  fontWeight: '300',
                  margin: 0,
                  lineHeight: '1.6'
                }}>
                  AI 에이전트가 TPO, 날씨, 스타일, 컬러 등 다양한 요소를<br />
                  종합적으로 분석하여 당신의 의도를 정확히 파악합니다.
                </p>
              </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center relative self-stretch w-full">
        {/* 세 번째 섹션 */}
        <div className="pt-[300px] pb-[120px] px-[10px] relative self-stretch w-full flex-[0_0_auto] overflow-hidden">
          {/* 이미지를 절대 위치로 배치 (우측) */}
          <div className="absolute top-2/3 right-[10px] transform -translate-y-1/2 w-[400px] h-[320px] flex-shrink-0 z-10">
            <img
              className="w-full h-full object-cover rounded-3xl shadow-lg"
              alt="추천받아행복"
              src={추천받아행복}
            />
          </div>
          
          {/* 전체 화면 너비를 사용하는 텍스트 */}
          <div className="flex flex-col justify-center gap-0 relative w-full" style={{
            transform: 'translateY(20px)'
          }}>
            {/* 무한 흐르는 텍스트 - 전체 너비 */}
              <ScrollVelocity 
               texts={["Step 3. 최적의 코디를 추천합니다."]}
               velocity={20}
               className=""
               numCopies={5}
               parallaxStyle={{ height: '120px', width: '100vw', position: 'relative', left: '-10px' }}
                 scrollerStyle={{ 
                   fontSize: '7.5rem', 
                   lineHeight: '7rem',
                   fontFamily: 'YeogiOttaeJalnanGothic',
                   fontWeight: 'normal',
                   color: '#fffbeb',
                   opacity: 0.8,
                   marginRight: '0px'
                 }}
             />
             <ScrollVelocity
               texts={["Step 3. 최적의 코디를 추천합니다."]}
               velocity={-25}
               className=""
               numCopies={5}
               parallaxStyle={{ height: '100px', width: '100vw', position: 'relative', left: '-10px', top: '2px' }}
                 scrollerStyle={{ 
                   fontSize: '6.5rem', 
                   lineHeight: '5.5rem',
                   fontFamily: 'YeogiOttaeJalnanGothic',
                   fontWeight: 'bold',
                   color: '#fffbeb',
                   opacity: 0.5,
                   marginRight: '50px'
                 }}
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
              <div className="flex bg-lime-200 rounded-[10px]  shadow-lg" style={{
                transform: 'translateY(10px)',
                position: 'relative',
                marginLeft: '250px',
                width: 'fit-content',
                padding: '10px 20px'
              }}>
                <p className="text-lg" style={{
                  fontFamily: 'Escoredream',
                  color: '#023534',
                  fontSize: '1.8rem',
                  fontWeight: '300',
                  margin: 0,
                  lineHeight: '1.6'
                }}>
                  분석된 정보를 바탕으로 당신에게 가장 잘 어울리는<br />
                  코디를 즉시 생성하고 제안해 드립니다.
                </p>
              </div>
            </div>
        </div>

        {/* Testimonial Section */}
        <div
          ref={testimonialRef}
          className={`flex flex-col w-[1280px] h-[584px] items-start gap-12 px-16 py-12 relative
            ${testimonialInView ? fadeIn : fadeOut}
          `}
        >
          <header className="flex flex-col items-start gap-4 relative self-stretch w-full flex-[0_0_auto] bg-transparent">
            <div className="mt-[-1.00px] [font-family:'Inter-Bold',Helvetica] font-bold text-amber-50 opacity-90 text-5xl tracking-[-0.96px] leading-[57.6px] relative flex items-center justify-center self-stretch">
              당신의 Style에 도움을 줄 수 있는
            </div>

            <div className="[font-family:'Inter-Medium',Helvetica] font-medium text-[#daa520] text-xl tracking-[-0.10px] leading-[29.0px] relative flex items-center justify-center self-stretch">
              저희만의 장점 3가지를 알려드릴게요!
          </div>
          </header>

          <div className="flex items-center justify-center gap-8 pl-8 pr-0 py-0 relative self-stretch w-full flex-[0_0_auto]">
            {/* Card 1 */}
            <div
              ref={card1Ref}
              className={`flex flex-col max-w-[388px] w-[336px] h-[280px] items-start justify-between p-8 relative bg-white rounded-2xl overflow-hidden border border-solid border-[#0000001a] shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300
                ${card1InView ? `${fadeIn} ${scaleIn}` : `${fadeOut} ${scaleOut}`}
              `}
            >
              <p className="relative self-stretch mt-[-1.00px] [font-family:'Inter-Medium',Helvetica] font-medium text-black text-lg tracking-[-0.09px] leading-[26.1px]">
                In the garden of life, some things are just very sweet. This is
                one of them.
              </p>

              <div className="flex items-center gap-4 relative self-stretch w-full flex-[0_0_auto]">
                <img
                  className={`relative w-12 h-12 aspect-[1] object-cover transition-transform duration-500 hover:rotate-3
                    ${card1InView ? 'rotate-0' : 'rotate-12'}
                  `}
                  alt="Image"
                  src={image3}
                />

                <div className="flex flex-col items-start gap-0.5 relative flex-1 grow">
                  <div className="mt-[-1.00px] [font-family:'Inter-SemiBold',Helvetica] font-semibold text-black leading-6 relative flex items-center justify-center self-stretch text-base tracking-[-0.08px]">
                    Andi Antennae
                  </div>

                  <div className="[font-family:'Inter-Medium',Helvetica] font-medium text-[#0000008c] leading-[22.4px] relative flex items-center justify-center self-stretch text-base tracking-[-0.08px]">
                    Transport at Suite Nectar
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2 */}
            <div
              ref={card2Ref}
              className={`flex flex-col max-w-[388px] w-[336px] h-[280px] items-start justify-between p-8 relative bg-white rounded-2xl overflow-hidden border border-solid border-[#0000001a] shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300
                ${card2InView ? `${fadeIn} ${scaleIn}` : `${fadeOut} ${scaleOut}`}
              `}
            >
              <p className="relative flex items-center justify-center w-[272px] mt-[-1.00px] [font-family:'Inter-Medium',Helvetica] font-medium text-black text-lg tracking-[-0.09px] leading-[26.1px]">
                Your expectations will fly sky high. I felt like I was soaring.
              </p>

              <div className="flex items-center gap-4 relative self-stretch w-full flex-[0_0_auto]">
                <img
                  className={`relative w-12 h-12 aspect-[1] object-cover transition-transform duration-500 hover:rotate-3
                    ${card2InView ? 'rotate-0' : 'rotate-12'}
                  `}
                  alt="Image"
                  src={image4}
                />

                <div className="flex flex-col items-start gap-0.5 relative flex-1 grow">
                  <div className="mt-[-1.00px] [font-family:'Inter-SemiBold',Helvetica] font-semibold text-black leading-6 relative flex items-center justify-center self-stretch text-base tracking-[-0.08px]">
                    Wanda Wingleton
                  </div>

                  <div className="[font-family:'Inter-Medium',Helvetica] font-medium text-[#0000008c] leading-[22.4px] relative flex items-center justify-center self-stretch text-base tracking-[-0.08px]">
                    Lepidopterist at Butterflai
                  </div>
                </div>
            </div>
          </div>

            {/* Card 3 */}
            <div
              ref={card3Ref}
              className={`flex flex-col max-w-[388px] w-[336px] h-[280px] items-start justify-between p-8 relative bg-white rounded-2xl overflow-hidden border border-solid border-[#0000001a] shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-300
                ${card3InView ? `${fadeIn} ${scaleIn}` : `${fadeOut} ${scaleOut}`}
              `}
            >
              <p className="relative flex items-center justify-center w-[272px] mt-[-1.00px] [font-family:'Inter-Medium',Helvetica] font-medium text-black text-lg tracking-[-0.09px] leading-[26.1px]">
                Using this felt like it transformed me completely.
              </p>

              <div className="flex items-center gap-4 relative self-stretch w-full flex-[0_0_auto]">
                <img
                  className={`relative w-12 h-12 aspect-[1] object-cover transition-transform duration-500 hover:rotate-3
                    ${card3InView ? 'rotate-0' : 'rotate-12'}
                  `}
                  alt="Image"
                  src={image}
                />

                <div className="flex flex-col items-start gap-0.5 relative flex-1 grow">
                  <div className="mt-[-1.00px] [font-family:'Inter-SemiBold',Helvetica] font-semibold text-black leading-6 relative flex items-center justify-center self-stretch text-base tracking-[-0.08px]">
                    Carl Caterpillar
                  </div>

                  <p className="[font-family:'Inter-Medium',Helvetica] font-medium text-[#0000008c] leading-[22.4px] relative flex items-center justify-center self-stretch text-base tracking-[-0.08px]">
                    Growth at Cocoon &amp; Co.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* OQ is Real Section */}
      <div className="relative w-[1280px] h-[821px] bg-green">
          <button 
            onClick={() => navigate('/login')}
            className="absolute top-[111px] left-[calc(50.00%_-_562px)] w-[1124px] h-[187px] flex bg-amber-50 rounded-[999px] overflow-hidden hover:shadow-lg cursor-pointer group"
            style={{
              position: 'relative',
              isolation: 'isolate'
            }}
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
            className="flex items-center justify-center mt-[67.5px] w-[634px] h-[52px] ml-[245px] [font-family:'Inter-Medium',Helvetica] font-medium text-green-950 group-hover:text-amber-100 text-4xl tracking-[-0.18px] leading-[52.2px] whitespace-nowrap transition-colors duration-500 delay-200"
            style={{
              position: 'relative',
              zIndex: 2
            }}
          >
            궁금하지 않나요? OQ 이후 당신의 모습이?
          </p>
        </button>

        <div
          ref={oqRealRef}
          className={`absolute top-[426px] left-[calc(50.00%_-_393px)] h-[186px] flex items-center justify-center [font-family:'Inter-Medium',Helvetica] font-medium text-amber-50 text-9xl tracking-[-0.64px] leading-[185.6px] whitespace-nowrap transition-all duration-1000
            ${oqRealInView ? 'opacity-100 transform scale-100' : 'opacity-0 transform scale-95'}
          `}
        >
          OQ&nbsp;&nbsp;&nbsp;&nbsp;is&nbsp;&nbsp;&nbsp;&nbsp;real
        </div>

        <div className="absolute top-[436px] left-[825px] w-[213px] h-[18px] flex gap-[41px]">
          <div className="w-[18px] h-[18px] bg-amber-50 rounded-[9px] border border-solid border-[#33302e91]" />

          <div className="w-[18px] h-[18px] bg-amber-50 rounded-[9px] border border-solid border-[#33302e91]" />

          <div className="w-[18px] h-[18px] bg-amber-50 rounded-[9px] border border-solid border-[#33302e91]" />

          <div className="w-[18px] h-[18px] bg-amber-50 rounded-[9px] border border-solid border-[#33302e91]" />
        </div>

        
      </div>
    </div>
  );
}



export default LandingPage;

