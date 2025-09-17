import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const LandingPage = () => {
    const navigate = useNavigate();
    const [currentSlide, setCurrentSlide] = useState(0);
    const [isLoaded, setIsLoaded] = useState(false);

    const slides = [
      {
        title: "당신만의 스타일을",
        subtitle: "발견하세요",
        description: "AI가 분석하는 개인 맞춤형 패션 추천",
        image: "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&h=1200&fit=crop",
        colors: { primary: "#ec4899", secondary: "#a855f7" }
      },
      {
        title: "AI가 추천하는",
        subtitle: "퍼스널 스타일링",
        description: "TPO 기반 스마트한 코디 제안",
        image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&h=1200&fit=crop",
        colors: { primary: "#3b82f6", secondary: "#0d9488" }
      },
      {
        title: "트렌드를 리드하는",
        subtitle: "패션 큐레이션",
        description: "최신 트렌드와 개인 취향의 완벽한 조화",
        image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&h=1200&fit=crop",
        colors: { primary: "#f97316", secondary: "#dc2626" }
      }
    ];

    useEffect(() => {
      const timer = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % slides.length);
      }, 4000);
      return () => clearInterval(timer);
    }, []);

    useEffect(() => {
      const timer = setTimeout(() => setIsLoaded(true), 100);
      return () => clearTimeout(timer);
    }, []);

    const handleSignUpPage = () => {
      navigate('/signup')
    }
    const handleLogInPage = () => {
      navigate('/login')
    }

    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#000000',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}>
        {/* 배경 이미지 슬라이드 */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
          {slides.map((slide, index) => (
            <div
              key={index}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                opacity: index === currentSlide ? 1 : 0,
                transition: 'opacity 1s ease-in-out'
              }}
            >
              <img
                src={slide.image}
                alt=""
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
              />
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'linear-gradient(to bottom, rgba(0,0,0,0.3), rgba(0,0,0,0.5), rgba(0,0,0,0.9))'
              }}></div>
            </div>
          ))}
        </div>

        {/* 콘텐츠 */}
        <div style={{
          position: 'relative',
          zIndex: 10,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '48px 24px'
        }}>
          {/* 상단 로고 */}
          <div style={{ textAlign: 'center', paddingTop: '48px' }}>
            <div style={{
              width: '80px',
              height: '80px',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
              backdropFilter: 'blur(10px)',
              borderRadius: '24px',
              margin: '0 auto 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: isLoaded ? 'scale(1)' : 'scale(0.8)',
              transition: 'transform 0.6s ease-out'
            }}>
              <span style={{ color: 'white', fontSize: '28px', fontWeight: 'bold' }}>F</span>
            </div>
            <div style={{
              color: 'rgba(255, 255, 255, 0.8)',
              fontSize: '14px',
              fontWeight: '500',
              opacity: isLoaded ? 1 : 0,
              transition: 'opacity 0.8s ease-out 0.2s'
            }}>
              Fashion AI
            </div>
          </div>

          {/* 중앙 타이틀 */}
          <div style={{ textAlign: 'center', color: 'white' }}>
            <div style={{ position: 'relative', height: '200px', marginBottom: '32px' }}>
              {slides.map((slide, index) => (
                <div
                  key={index}
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    opacity: index === currentSlide ? 1 : 0,
                    transform: index === currentSlide ? 'translateY(0)' : 'translateY(-20px)',
                    transition: 'all 0.6s ease-out'
                  }}
                >
                  <h1 style={{
                    fontSize: '48px',
                    fontWeight: 'bold',
                    marginBottom: '8px',
                    lineHeight: '1.1'
                  }}>{slide.title}</h1>
                  <h2 style={{
                    fontSize: '36px',
                    fontWeight: 'bold',
                    background: `linear-gradient(135deg, ${slide.colors.primary}, ${slide.colors.secondary})`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    marginBottom: '12px'
                  }}>
                    {slide.subtitle}
                  </h2>
                  <p style={{
                    fontSize: '16px',
                    color: 'rgba(255, 255, 255, 0.8)',
                    margin: 0,
                    fontWeight: '400'
                  }}>
                    {slide.description}
                  </p>
                </div>
              ))}
            </div>

            {/* 슬라이드 인디케이터 */}
            <div style={{
              display: 'flex',
              justifyContent: 'center',
              gap: '8px',
              marginBottom: '48px'
            }}>
              {slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  style={{
                    height: '8px',
                    width: index === currentSlide ? '32px' : '8px',
                    backgroundColor: index === currentSlide ? 'white' : 'rgba(255, 255, 255, 0.4)',
                    border: 'none',
                    borderRadius: '4px',
                    transition: 'all 0.3s ease',
                    cursor: 'pointer'
                  }}
                />
              ))}
            </div>
          </div>

          {/* 하단 버튼 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <button
              onClick={handleSignUpPage}
              style={{
                width: '100%',
                padding: '20px',
                backgroundColor: 'white',
                color: 'black',
                fontWeight: '600',
                borderRadius: '16px',
                border: 'none',
                fontSize: '16px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: '0 4px 16px rgba(255, 255, 255, 0.1)'
              }}
              onMouseOver={(e) => {
                (e.target as HTMLElement).style.transform = 'translateY(-2px)';
                (e.target as HTMLElement).style.boxShadow = '0 8px 24px rgba(255, 255, 255, 0.2)';
              }}
              onMouseOut={(e) => {
                (e.target as HTMLElement).style.transform = 'translateY(0)';
                (e.target as HTMLElement).style.boxShadow = '0 4px 16px rgba(255, 255, 255, 0.1)';
              }}
            >
              시작하기
            </button>
            <button
              onClick={handleLogInPage}
              style={{
                width: '100%',
                padding: '20px',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                backdropFilter: 'blur(10px)',
                color: 'white',
                fontWeight: '600',
                borderRadius: '16px',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                fontSize: '16px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onMouseOver={(e) => {
                (e.target as HTMLElement).style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
                (e.target as HTMLElement).style.transform = 'translateY(-2px)';
              }}
              onMouseOut={(e) => {
                (e.target as HTMLElement).style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
                (e.target as HTMLElement).style.transform = 'translateY(0)';
              }}
            >
              이미 계정이 있으신가요?
            </button>

            <p style={{
              textAlign: 'center',
              color: 'rgba(255, 255, 255, 0.6)',
              fontSize: '12px',
              marginTop: '24px',
              lineHeight: '1.4'
            }}>
              가입하시면 서비스 약관 및 개인정보 처리방침에 동의하게 됩니다
            </p>
          </div>
        </div>
      </div>
    )
}



export default LandingPage;

