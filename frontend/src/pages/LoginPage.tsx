import {useEffect, useState, useMemo} from 'react';
import { useNavigate } from 'react-router-dom';
import OQ_Logo from '../assets/logos/OQ_Logo_white.png';
import LoginImage from '../assets/source/로그인이미지.png';
import useUserStore from '../stores/userStore';
import { useCapsLock } from '../hooks/useCapsLock';
import CapsLockWarning from '../components/common/CapsLockWarning';

// CSS for responsive design
const styles = `
  .login-container {
    height: 100vh;
    background-color: #ffffff;
    display: flex;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    overflow: hidden;
  }

  .login-container input {
    color: #111827 !important;
  }

  .login-container input::placeholder {
    color: #6b7280 !important;
  }

  .login-form-section {
    width: 50%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 60px 80px;
    height: 100vh;
    background-color: #023534;
  }

  .login-image-section {
    width: 50%;
    background-image: url(${LoginImage});
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    position: relative;
    height: 100vh;
  }

  @keyframes login-fade-out {
    0% {
      opacity: 1;
    }
    80% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }

  @media (max-width: 768px) {
    .login-container {
      flex-direction: column;
      background-color: #023534;
      min-height: 100vh;
    }

    .login-form-section {
    width: 100%;
    order: 1;
    padding: 80px 24px 40px;
    height: 100vh;
    min-height: 100vh;
    }

    .login-image-section {
      display: none;
    }

    .login-image-section.mobile-intro-active {
      display: block;
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      width: 100%;
      height: 100%;
      min-height: 100vh;
      margin: 0;
      background-position: center;
      background-size: cover;
      background-repeat: no-repeat;
      z-index: 999;
      opacity: 1;
      pointer-events: none;
      animation: login-fade-out 1.2s forwards;
    }

    .mobile-back-button {
      position: absolute;
      top: 16px;
      left: 16px;
      z-index: 10;
    }
  }
`;

// Add styles to document head
if (typeof document !== 'undefined') {
  const existing = document.getElementById('login-responsive-styles');
  if (!existing) {
    const styleSheet = document.createElement("style");
    styleSheet.type = "text/css";
    styleSheet.id = 'login-responsive-styles';
    styleSheet.innerText = styles;
    document.head.appendChild(styleSheet);
  }
}

const LogInPage = () => {
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [rememberLoginId, setRememberLoginId] = useState(false);
  const [autoLogin, setAutoLogin] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileIntro, setShowMobileIntro] = useState(false);
  const capsLockOn = useCapsLock();
  const setUser = useUserStore((state) => state.setUser);
  const BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const navigate = useNavigate();

  useEffect(() => {
    const handleResize = () => {
      if (typeof window !== 'undefined') {
        setIsMobile(window.innerWidth <= 768);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    if (!isMobile) {
      setShowMobileIntro(false);
      return undefined;
    }

    setShowMobileIntro(true);
    const timer = window.setTimeout(() => {
      setShowMobileIntro(false);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [isMobile]);

  useEffect(() => {
    const savedLoginId = localStorage.getItem('rememberedLoginId');
    const isAutoLoginEnabled = localStorage.getItem('autoLogin') === 'true';

    if (savedLoginId) {
      setLoginId(savedLoginId);
      setRememberLoginId(true);
    }

    if (isAutoLoginEnabled) {
      setAutoLogin(true);
      const savedPassword = localStorage.getItem('rememberedPassword');
      if (savedPassword && savedLoginId) {
        setPassword(savedPassword);
        handleAutoLogin(savedLoginId, savedPassword);
      }
    }
  }, []);

  const handleAutoLogin = async (savedLoginId: string, savedPassword: string) => {
    try {
      const response = await fetch(`${BASE_URL}/api/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginId: savedLoginId, password: savedPassword })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.accessToken) {
          localStorage.setItem('accessToken', data.accessToken);
        }
        if (data.refreshToken) {
          localStorage.setItem('refreshToken', data.refreshToken);
        }
        navigate('/main');
      }
    } catch (err) {
      console.error('자동 로그인 실패', err);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(''); // 에러 초기화



    try {
        const response = await fetch(`${BASE_URL}/api/users/login`, {
            method : 'POST',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify({loginId, password})
        });

        if(!response.ok){
            const errorData = await response.json();

            // 상태 코드에 따른 구체적인 에러 메시지
            if (response.status === 404) {
                setLoginError('존재하지 않는 사용자입니다.');
                return;
            } else if (response.status === 401) {
                setLoginError('아이디 또는 비밀번호가 올바르지 않습니다.');
                return;
            }

            setLoginError(errorData.message || '로그인에 실패하였습니다.');
            return;
        }

        const data = await response.json();
        console.log('로그인 응답:', data);

        // JWT 토큰을 localStorage에 저장
        if (data.accessToken) {
            localStorage.setItem('accessToken', data.accessToken);
        }
        if (data.refreshToken) {
            localStorage.setItem('refreshToken', data.refreshToken);
        }

        if (data.user) {
          setUser({
            userId: data.user.userId,
            nickname: data.user.nickName,
            email: data.user.email,
            modelImg: data.user.modelImg, // ⚠️ 백엔드 응답 키 확인 필요
          });
        }

        // 아이디 기억하기 기능
        if (rememberLoginId) {
            localStorage.setItem('rememberedLoginId', loginId);
        } else {
            localStorage.removeItem('rememberedLoginId');
        }

        // 자동 로그인 기능
        if (autoLogin) {
            localStorage.setItem('autoLogin', 'true');
            localStorage.setItem('rememberedPassword', password);
        } else {
            localStorage.setItem('autoLogin', 'false');
            localStorage.removeItem('rememberedPassword');
        }

        navigate('/main');

    } catch (err: any) {
        console.error('로그인 실패', err);
        setLoginError(err.message || '네트워크 오류가 발생했습니다. 다시 시도해주세요.');
    }
  };

  const backButtonStyle = useMemo(() => ({
    position: 'absolute' as const,
    top: isMobile ? '20px' : '30px',
    left: isMobile ? '20px' : '30px',
    width: isMobile ? '36px' : '40px',
    height: isMobile ? '36px' : '40px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: '8px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s',
    color: '#ffffff',
    fontSize: isMobile ? '18px' : '20px'
  }), [isMobile]);

  const logoWrapperStyle = useMemo(() => ({
    width: isMobile ? '200px' : '280px',
    height: isMobile ? '80px' : '100px',
    margin: isMobile ? '0 auto 28px' : '0 auto 35px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '20px',
    backdropFilter: 'blur(10px)',
    boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
  }), [isMobile]);

  const logoImageStyle = useMemo(() => ({
    width: isMobile ? '200px' : '300px',
    height: 'auto'
  }), [isMobile]);

  const taglineStyle = useMemo(() => ({
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: isMobile ? '12px' : '16px',
    margin: 0,
    fontWeight: '400',
    letterSpacing: '0.3px'
  }), [isMobile]);

  const formWrapperStyle = useMemo(() => ({
    display: 'flex',
    flexDirection: 'column' as const,
    gap: isMobile ? '8px' : '20px',
    width: '100%',
    maxWidth: isMobile ? '230px' : '360px'
  }), [isMobile]);

  const inputStyle = useMemo(() => ({
    width: '100%',
    padding: isMobile ? '8px 10px' : '14px 18px',
    border: '2px solid #e5e7eb',
    borderRadius: '6px',
    fontSize: isMobile ? '10px' : '15px',
    backgroundColor: '#ffffff',
    outline: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s'
  }), [isMobile]);

  const errorBoxStyle = useMemo(() => ({
    padding: isMobile ? '8px' : '12px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '8px',
    color: '#dc2626',
    fontSize: isMobile ? '10px' : '14px',
    textAlign: 'center' as const
  }), [isMobile]);

  const submitButtonStyle = useMemo(() => ({
    width: '100%',
    padding: isMobile ? '8px' : '16px',
    backgroundColor: 'rgba(16, 185, 129, 0.5)',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontSize: isMobile ? '10px' : '16px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.2s, transform 0.2s, box-shadow 0.2s',
    boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)',
    backdropFilter: 'blur(10px)'
  }), [isMobile]);

  const checkboxLabelStyle = useMemo(() => ({
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    cursor: 'pointer',
    fontSize: isMobile ? '10px' : '14px'
  }), [isMobile]);

  const checkboxStyle = useMemo(() => ({
    width: isMobile ? '14px' : '20px',
    height: isMobile ? '14px' : '20px',
    borderRadius: '3px',
    cursor: 'pointer',
    appearance: 'none' as const,
    border: '2px solid #ffffff'
  }), [isMobile]);

  const bottomLinksContainerStyle = useMemo(() => ({
    marginTop: isMobile ? '25px' : '60px',
    marginRight: isMobile ? '10px' : '40px',
    textAlign: 'center' as const,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: isMobile ? '6px' : '16px',
    width: '100%',
    maxWidth: isMobile ? '320px' : '400px'
  }), [isMobile]);

  const bottomLinkRowStyle = useMemo(() => ({
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    
    gap: isMobile ? '20px' : '24px',
    fontSize: isMobile ? '10px' : '14px'
  }), [isMobile]);

  const bottomLinkStyle = useMemo(() => ({
    color: '#d1d5db',
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    transition: 'color 0.2s',
    fontSize: isMobile ? '12px' : '14px'
  }), [isMobile]);

  const signUpTextStyle = useMemo(() => ({
    color: '#d1d5db',
    fontSize: isMobile ? '12px' : '14px'
  }), [isMobile]);

  const signUpButtonStyle = useMemo(() => ({
    color: '#10b981',
    fontWeight: '600',
    backgroundColor: 'transparent',
    border: 'none',
    cursor: 'pointer',
    textDecoration: 'none',
    transition: 'text-decoration 0.2s',
    fontSize: isMobile ? '12px' : '14px'
  }), [isMobile]);

  return (
    <div className="login-container">
      {/* 왼쪽 로그인 섹션 */}
      <div className="login-form-section">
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

        {/* 로고 영역 */}
        <div style={{ textAlign: 'center', marginBottom: isMobile ? '36px' : '50px' }}>
          <div style={logoWrapperStyle}>
            <img src={OQ_Logo} alt="OQ Logo" style={logoImageStyle} />
          </div>

          <p style={taglineStyle}>
            오늘의 큐레이션을 만나보세요
          </p>
        </div>

        {/* 로그인 폼 */}
        <form onSubmit={handleLogin} style={formWrapperStyle}>
          <div>
            <input
              id="id"
              type="text"
              value={loginId}
              onChange={(e) => {
                setLoginId(e.target.value);
                if (loginError) setLoginError(''); // 입력 시 에러 초기화
              }}
              placeholder="아이디"
              style={{
                width: '100%',
                padding: isMobile ? '8px 10px' : '14px 18px',
                border: '2px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: isMobile ? '10px' : '15px',
                backgroundColor: '#ffffff',
                color: '#111827',
                outline: 'none',
                transition: 'border-color 0.2s, box-shadow 0.2s'
              }}
              onFocus={(e) => {
                (e.target as HTMLElement).style.borderColor = '#10b981';
                (e.target as HTMLElement).style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.2)';
              }}
              onBlur={(e) => {
                (e.target as HTMLElement).style.borderColor = '#e5e7eb';
                (e.target as HTMLElement).style.boxShadow = 'none';
              }}
            />
          </div>

          <div style={{ position: 'relative' }}>
            <input
              id="pw"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (loginError) setLoginError(''); // 입력 시 에러 초기화
              }}
              placeholder="비밀번호"
              style={{
                width: '100%',
                padding: isMobile ? '8px 10px' : '14px 18px',
                border: '2px solid #e5e7eb',
                borderRadius: '6px',
                fontSize: isMobile ? '10px' : '15px',
                backgroundColor: '#ffffff',
                color: '#111827',
                outline: 'none',
                transition: 'border-color 0.2s, box-shadow 0.2s'
              }}
              onFocus={(e) => {
                setPasswordFocused(true);
                (e.target as HTMLElement).style.borderColor = '#10b981';
                (e.target as HTMLElement).style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.2)';
              }}
              onBlur={(e) => {
                setPasswordFocused(false);
                (e.target as HTMLElement).style.borderColor = '#e5e7eb';
                (e.target as HTMLElement).style.boxShadow = 'none';
              }}
            />
            <CapsLockWarning show={passwordFocused && capsLockOn} position="bottom" />
          </div>



          {/* 로그인 에러 메시지 */}
          {loginError && (
            <div style={errorBoxStyle}>
              {loginError}
            </div>
          )}

          <button
            type="submit"
            style={submitButtonStyle}
            onMouseOver={(e) => {
              (e.target as HTMLElement).style.backgroundColor = 'rgba(5, 150, 105, 0.5)';
              (e.target as HTMLElement).style.transform = 'translateY(-2px)';
              (e.target as HTMLElement).style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.4)';
            }}
            onMouseOut={(e) => {
              (e.target as HTMLElement).style.backgroundColor = 'rgba(16, 185, 129, 0.5)';
              (e.target as HTMLElement).style.transform = 'translateY(0)';
              (e.target as HTMLElement).style.boxShadow = '0 4px 14px rgba(16, 185, 129, 0.3)';
            }}
          >
            Sign in
          </button>

          <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <label style={checkboxLabelStyle}>
                <input
                  type="checkbox"
                  checked={rememberLoginId}
                  onChange={(e) => setRememberLoginId(e.target.checked)}
                  style={{
                    ...checkboxStyle,
                    backgroundColor: rememberLoginId ? '#ffffff' : '#023534'
                  }}
                />
                <span style={{ fontSize: isMobile ? '13px' : '14px', color: '#ffffff' }}>아이디 저장</span>
              </label>
              <label style={checkboxLabelStyle}>
                <input
                  type="checkbox"
                  checked={autoLogin}
                  onChange={(e) => setAutoLogin(e.target.checked)}
                  style={{
                    ...checkboxStyle,
                    backgroundColor: autoLogin ? '#ffffff' : '#023534'
                  }}
                />
                <span style={{ fontSize: isMobile ? '13px' : '14px', color: '#ffffff' }}>자동 로그인</span>
              </label>
            </div>
        </form>

        {/* 하단 링크들 */}
        <div style={bottomLinksContainerStyle}>
          <div style={bottomLinkRowStyle}>
            <button
              onClick={() => navigate('/reset-password')}
              style={bottomLinkStyle}
              onMouseOver={(e) => (e.target as HTMLElement).style.color = '#10b981'}
              onMouseOut={(e) => (e.target as HTMLElement).style.color = '#d1d5db'}
            >
              Forgot Password?
            </button>
            <span style={{ color: '#d1d5db' }}>|</span>
            <button
              onClick={() => navigate('/find-id')}
              style={bottomLinkStyle}
              onMouseOver={(e) => (e.target as HTMLElement).style.color = '#10b981'}
              onMouseOut={(e) => (e.target as HTMLElement).style.color = '#d1d5db'}
            >
              Forgot ID?
            </button>
          </div>
          <div>
            <span style={signUpTextStyle}>
              Don't you have an account?{' '}
            </span>
            <button
              onClick={() => navigate('/signup')}
              style={signUpButtonStyle}
              onMouseOver={(e) => (e.target as HTMLElement).style.textDecoration = 'underline'}
              onMouseOut={(e) => (e.target as HTMLElement).style.textDecoration = 'none'}
            >
              Sign up
            </button>
          </div>
        </div>
      </div>

      {/* 오른쪽 패션 큐레이션 섹션 */}
      <div className="login-image-section">
        {/* 오버레이 */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.3)'
        }}></div>
      </div>
    </div>
  );
}

export default LogInPage;