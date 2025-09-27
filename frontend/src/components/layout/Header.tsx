import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  onMenuToggle: () => void;
  isMenuOpen: boolean;
  showLoginButton?: boolean;
}

const Header: React.FC<HeaderProps> = ({ onMenuToggle, isMenuOpen, showLoginButton = false }) => {
  const navigate = useNavigate();
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const controlHeader = () => {
      const currentScrollY = window.scrollY;
      
      // 스크롤 방향 감지
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        // 스크롤 다운 - 헤더 숨기기
        setIsVisible(false);
      } else {
        // 스크롤 업 - 헤더 보이기
        setIsVisible(true);
      }
      
      setLastScrollY(currentScrollY);
    };

    // 스크롤 이벤트 리스너 등록
    window.addEventListener('scroll', controlHeader, { passive: true });
    
    return () => {
      window.removeEventListener('scroll', controlHeader);
    };
  }, [lastScrollY]);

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

  const containerClasses = useMemo(
    () => (isMobile
      ? 'flex items-center justify-between px-4 py-4 w-full'
      : 'flex items-center justify-between px-8 py-5 max-w-7xl mx-auto'),
    [isMobile]
  );

  const navListClasses = useMemo(
    () => (isMobile
      ? 'flex items-center gap-4'
      : 'flex space-x-8'),
    [isMobile]
  );

  const navLinkClass = useMemo(
    () => `header__nav-lnk text-white transition-all duration-300 font-medium tracking-wider transform hover:translate-y-[-2px] hover:drop-shadow-lg ${isMobile ? 'text-sm' : 'text-base'}`,
    [isMobile]
  );

  const buttonClass = useMemo(
    () => `header__nav-lnk text-white transition-all duration-300 font-medium tracking-wider border border-white rounded-full hover:bg-white transform hover:scale-105 hover:shadow-lg ${isMobile ? 'px-3 py-1.5 text-sm' : 'px-4 py-2 text-base'} ${!showLoginButton && isMenuOpen ? 'bg-white text-black' : ''}`,
    [isMobile, isMenuOpen, showLoginButton]
  );

  return (
    <header 
      className={`fixed top-0 left-0 right-0 z-50 bg-transparent transition-transform duration-500 ease-in-out ${
        isVisible ? 'translate-y-0' : '-translate-y-full'
      }`}
      
    >
      <div className={containerClasses}>
        {/* Logo */}
        <div className="header__logo-wrap">
          <a 
            href="/" 
            className="header__logo mb-2 flex items-center transform transition-transform duration-300 hover:scale-105" 
            style={{ fontFamily: 'MapoFlowerIsland' }}
          >
            <span className="text-white text-2xl font-bold drop-shadow-lg">OQ</span>
          </a>
        </div>

        {/* Navigation */}
        <div className="header__right">
          <nav className="header__nav">
            {/* Navigation Links */}
            <ul className={navListClasses}>
              <li className="header__nav-item">
                <a 
                  href="/main" 
                  className={`${navLinkClass} hover:text-gray-300`}
                  style={{ fontFamily: 'YeogiOttaeJalnanGothic' }}
                >
                  MAIN
                </a>
              </li>
              <li className="header__nav-item">
                <a 
                  href="/services" 
                  className={`${navLinkClass} hover:text-gray-300`}
                  style={{ fontFamily: 'YeogiOttaeJalnanGothic' }}
                >
                  SERVICES
                </a>
              </li>
              <li className="header__nav-item">
                <a 
                  href="/about" 
                  className={`${navLinkClass} hover:text-gray-300`}
                  style={{ fontFamily: 'YeogiOttaeJalnanGothic' }}
                >
                  ABOUT
                </a>
              </li>
              <li className={`header__nav-item ${isMobile ? '' : 'transform translate-y-[-10px]'}`}>
                <button 
                  onClick={showLoginButton ? () => navigate('/login') : onMenuToggle}
                  className={`${buttonClass} ${isMobile ? '' : 'hover:text-black'}`}
                  style={{ fontFamily: 'YeogiOttaeJalnanGothic' }}
                >
                  {showLoginButton ? 'LOGIN' : 'MENU'}
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </div>
      
      {/* Animated border bottom */}
      <div 
        className={`absolute bottom-3 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent transition-opacity duration-500 ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </header>
  );
};

export default Header;
