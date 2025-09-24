import React, { useState, useEffect } from 'react';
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

  return (
    <header 
      className={`fixed top-0 left-0 right-0 z-50 bg-transparent transition-transform duration-500 ease-in-out ${
        isVisible ? 'translate-y-0' : '-translate-y-full'
      }`}
      
    >
      <div className="flex items-center justify-between px-8 py-5 max-w-7xl mx-auto">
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
            <ul className="flex space-x-8">
              <li className="header__nav-item">
                <a 
                  href="/main" 
                  className="header__nav-lnk text-white hover:text-gray-300 transition-all duration-300 font-medium tracking-wider transform hover:translate-y-[-2px] hover:drop-shadow-lg"
                  style={{ fontFamily: 'YeogiOttaeJalnanGothic' }}
                >
                  MAIN
                </a>
              </li>
              <li className="header__nav-item">
                <a 
                  href="/services" 
                  className="header__nav-lnk text-white hover:text-gray-300 transition-all duration-300 font-medium tracking-wider transform hover:translate-y-[-2px] hover:drop-shadow-lg"
                  style={{ fontFamily: 'YeogiOttaeJalnanGothic' }}
                >
                  SERVICES
                </a>
              </li>
              <li className="header__nav-item">
                <a 
                  href="/about" 
                  className="header__nav-lnk text-white hover:text-gray-300 transition-all duration-300 font-medium tracking-wider transform hover:translate-y-[-2px] hover:drop-shadow-lg"
                  style={{ fontFamily: 'YeogiOttaeJalnanGothic' }}
                >
                  ABOUT
                </a>
              </li>
              <li className="header__nav-item transform translate-y-[-10px]">
                <button 
                  onClick={showLoginButton ? () => navigate('/login') : onMenuToggle}
                  className={`header__nav-lnk text-white hover:text-black transition-all duration-300 font-medium tracking-wider border border-white px-4 py-2 rounded-full hover:bg-white transform hover:scale-105 hover:shadow-lg ${
                    !showLoginButton && isMenuOpen ? 'bg-white text-black' : ''
                  }`}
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
