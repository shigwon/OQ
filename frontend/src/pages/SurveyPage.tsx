import React, { useCallback, useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import StyleCategorySelector from '../components/StyleCategorySelector';

const SurveyPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobile, setIsMobile] = useState<boolean>(false);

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

  const handleComplete = useCallback(
    (selectedCategories: number[]) => {
      navigate('/select-model', {
        state: {
          selectedCategories,
          from: location.pathname,
        },
      });
    },
    [navigate, location.pathname]
  );

  const handleSkip = useCallback(() => {
    navigate('/');
  }, [navigate]);

  const backButtonStyle = {
    position: 'fixed' as const,
    top: isMobile ? '16px' : '20px',
    left: isMobile ? '16px' : '20px',
    width: isMobile ? '32px' : '40px',
    height: isMobile ? '32px' : '40px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: '18%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: isMobile ? '18px' : '20px',
    fontFamily: 'Helvetica, sans-serif',
    color: '#ffffff',
    cursor: 'pointer',
    zIndex: 1000,
    transition: 'all 0.2s ease',
    backdropFilter: 'blur(10px)'
  };

  return (
    <>
      {/* 뒤로가기 버튼 */}
      <button
        onClick={() => navigate('/')}
        className="mobile-back-button"
        style={backButtonStyle}
        onMouseOver={(e) => {
          (e.target as HTMLElement).style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
          (e.target as HTMLElement).style.borderColor = 'rgba(255, 255, 255, 0.3)';
        }}
        onMouseOut={(e) => {
          (e.target as HTMLElement).style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
          (e.target as HTMLElement).style.borderColor = 'rgba(255, 255, 255, 0.2)';
        }}
      >
        ←
      </button>
      
      <StyleCategorySelector
        onComplete={handleComplete}
        onSkip={handleSkip}
      />
    </>
  );
};

export default SurveyPage;