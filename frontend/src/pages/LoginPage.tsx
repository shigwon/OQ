import {useEffect, useState} from 'react';
import { useNavigate } from 'react-router-dom';
import OQ_Logo from '../assets/logos/OQ_Logo_2.png';
import LoginImage from '../assets/source/로그인이미지.png';
import useUserStore from '../stores/userStore';

// CSS for responsive design
const styles = `
  .login-container {
    height: 100vh;
    background-color: #ffffff;
    display: flex;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    overflow: hidden;
  }

  .login-form-section {
    width: 50%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 60px 80px;
    height: 100vh;
    background-color: #050635;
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

  @media (max-width: 768px) {
    .login-container {
      flex-direction: column;
      background-color: #050635;
    }

    .login-form-section {
      width: 100%;
      order: 2;
      padding: 40px 20px;
      height: auto;
      min-height: calc(100vh - 250px);
    }

    .login-image-section {
      width: 100%;
      height: 250px;
      order: 1;
      margin: 0;
    }
  }
`;

// Add styles to document head
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement("style");
  styleSheet.type = "text/css";
  styleSheet.innerText = styles;
  document.head.appendChild(styleSheet);
}

const LogInPage = () => {
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [rememberLoginId, setRememberLoginId] = useState(false);
  const [autoLogin, setAutoLogin] = useState(false);
  const [loginError, setLoginError] = useState('');
  const setUser = useUserStore((state) => state.setUser);
  const BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const navigate = useNavigate();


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

  return (
    <div className="login-container">
      {/* 왼쪽 로그인 섹션 */}
      <div className="login-form-section">
        {/* 로고 영역 */}
        <div style={{ textAlign: 'center', marginBottom: '60px' }}>
          <div style={{
            width: '120px',
            height: '90px',
            background: '#ffffff',
            borderRadius: '20px',
            margin: '0 auto 30px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)'
          }}>
            <img src={OQ_Logo} alt="OQ Logo" style={{ width: '80px', height: '60px' }} />
          </div>
          
          <p style={{ 
            color: '#ffffff', 
            fontSize: '18px',
            margin: 0,
            fontWeight: '500'
          }}>
            Hellow! Enjoy Our Curation Service!! :)
          </p>
        </div>

        {/* 로그인 폼 */}
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%', maxWidth: '400px' }}>
          <div>
            <label style={{
              display: 'block',
              marginBottom: '8px',
              fontSize: '14px',
              fontWeight: '600',
              color: '#ffffff'
            }}>
              ID
            </label>
            <input
              id="id"
              type="text"
              value={loginId}
              onChange={(e) => {
                setLoginId(e.target.value);
                if (loginError) setLoginError(''); // 입력 시 에러 초기화
              }}
              placeholder="Enter your ID"
              style={{
                width: '100%',
                padding: '16px 20px',
                border: '2px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '16px',
                backgroundColor: '#ffffff',
                outline: 'none',
                transition: 'border-color 0.2s, box-shadow 0.2s'
              }}
              onFocus={(e) => {
                (e.target as HTMLElement).style.borderColor = '#2563eb';
                (e.target as HTMLElement).style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)';
              }}
              onBlur={(e) => {
                (e.target as HTMLElement).style.borderColor = '#e5e7eb';
                (e.target as HTMLElement).style.boxShadow = 'none';
              }}
            />
          </div>

          <div>
            <label style={{ 
              display: 'block', 
              marginBottom: '8px', 
              fontSize: '14px', 
              fontWeight: '600', 
              color: '#ffffff' 
            }}>
              Password
            </label>
            <input
              id="pw"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (loginError) setLoginError(''); // 입력 시 에러 초기화
              }}
              placeholder="At least 8 characters"
              style={{
                width: '100%',
                padding: '16px 20px',
                border: '2px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '16px',
                backgroundColor: '#ffffff',
                outline: 'none',
                transition: 'border-color 0.2s, box-shadow 0.2s'
              }}
              onFocus={(e) => {
                (e.target as HTMLElement).style.borderColor = '#2563eb';
                (e.target as HTMLElement).style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)';
              }}
              onBlur={(e) => {
                (e.target as HTMLElement).style.borderColor = '#e5e7eb';
                (e.target as HTMLElement).style.boxShadow = 'none';
              }}
            />
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer'
            }}>
              <input
                type="checkbox"
                checked={rememberLoginId}
                onChange={(e) => setRememberLoginId(e.target.checked)}
                style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              />
              <span style={{ fontSize: '14px', color: '#ffffff' }}>아이디 저장</span>
            </label>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer'
            }}>
              <input
                type="checkbox"
                checked={autoLogin}
                onChange={(e) => setAutoLogin(e.target.checked)}
                style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              />
              <span style={{ fontSize: '14px', color: '#ffffff' }}>자동 로그인</span>
            </label>
          </div>

          {/* 로그인 에러 메시지 */}
          {loginError && (
            <div style={{
              padding: '12px',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              color: '#dc2626',
              fontSize: '14px',
              textAlign: 'center'
            }}>
              {loginError}
            </div>
          )}

          <button
            type="submit"
            style={{
              width: '100%',
              padding: '16px',
              backgroundColor: '#ffffff',
              color: '#050635',
              border: 'none',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'background-color 0.2s, transform 0.2s'
            }}
            onMouseOver={(e) => {
              (e.target as HTMLElement).style.backgroundColor = '#f3f4f6';
              (e.target as HTMLElement).style.transform = 'translateY(-1px)';
            }}
            onMouseOut={(e) => {
              (e.target as HTMLElement).style.backgroundColor = '#ffffff';
              (e.target as HTMLElement).style.transform = 'translateY(0)';
            }}
          >
            Sign in
          </button>
        </form>

        {/* 하단 링크들 */}
        <div style={{
          marginTop: '40px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          width: '100%',
          maxWidth: '400px'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '24px',
            fontSize: '14px'
          }}>
            <button
              onClick={() => navigate('/reset-password')}
              style={{
                color: '#ffffff',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                transition: 'color 0.2s',
                fontSize: '14px'
              }}
              onMouseOver={(e) => (e.target as HTMLElement).style.color = '#e5e7eb'}
              onMouseOut={(e) => (e.target as HTMLElement).style.color = '#ffffff'}
            >
              Forgot Password?
            </button>
            <span style={{ color: '#ffffff' }}>|</span>
            <button
              onClick={() => navigate('/find-id')}
              style={{
                color: '#ffffff',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                transition: 'color 0.2s',
                fontSize: '14px'
              }}
              onMouseOver={(e) => (e.target as HTMLElement).style.color = '#e5e7eb'}
              onMouseOut={(e) => (e.target as HTMLElement).style.color = '#ffffff'}
            >
              Forgot ID?
            </button>
          </div>
          <div>
            <span style={{ color: '#ffffff', fontSize: '14px' }}>
              Don't you have an account?{' '}
            </span>
            <button
              onClick={() => navigate('/signup')}
              style={{
                color: '#2563eb',
                fontWeight: '600',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'none',
                transition: 'text-decoration 0.2s',
                fontSize: '14px'
              }}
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