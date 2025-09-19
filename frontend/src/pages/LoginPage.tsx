import {useEffect, useState} from 'react';
import { useNavigate } from 'react-router-dom';
import OQ_Logo from '../assets/characters/OQ_Logo_2.png'

const LogInPage = () => {
  const [loginId, setloginId] = useState("");
  const [password, setPassword] = useState("");
  const [rememberLoginId, setRememberLoginId] = useState(false);
  const [autoLogin, setAutoLogin] = useState(false);
  const [loginError, setLoginError] = useState('');
  const BASE_URL = import.meta.env.VITE_API_BASE_URL
  const navigate = useNavigate();

  useEffect(() => {
    const savedLoginId = localStorage.getItem('rememberedLoginId');
    const isAutoLoginEnabled = localStorage.getItem('autoLogin') === 'true';

    if (savedLoginId) {
      setloginId(savedLoginId);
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


    console.log("ID:", loginId, "PW:", password);
    // 실제 로그인 API 연동 부분
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* 모바일 헤더 */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '16px 24px',
        borderBottom: '1px solid #e5e7eb'
      }}>
        <button
          onClick={() => navigate(-1)}
          style={{
            width: '40px',
            height: '40px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'transparent',
            border: 'none',
            cursor: 'pointer',
            borderRadius: '8px'
          }}
          onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f3f4f6'}
          onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
        >
          <svg style={{ width: '24px', height: '24px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 style={{ fontSize: '18px', fontWeight: '600', margin: 0 }}>로그인</h1>
        <div style={{ width: '40px' }}></div>
      </div>

      {/* 메인 콘텐츠 */}
      <div style={{
        flex: 1,
        padding: '32px 24px',
        maxWidth: '400px',
        margin: '0 auto',
        width: '100%'
      }}>
        {/* 로고 또는 브랜드 이미지 영역 */}
        <div style={{ textAlign: 'center', marginBottom: '48px', marginTop: '32px' }}>
          <div style={{
            width: '130px',
            height: '98px',
            // background: 'linear-gradient(135deg, #1f2937, #374151)',
            // background: '#c5b7a3',
            background: '#fffff',
            borderRadius: '24px',
            margin: '0 auto 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {/* <span style={{ color: 'white', fontSize: '32px', fontWeight: 'bold' }}>F</span> */}
            <img src={OQ_Logo}/>
          </div>
          {/* <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px', color: '#111827' }}>Fashion Forward</h2> */}
          {/* <p style={{ color: '#6b7280', margin: 0 }}>
            당신만의 스타일을 찾아보세요
          </p> */}
        </div>

        {/* 로그인 폼 */}
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <input
              id="id"
              type="text"
              value={loginId}
              onChange={(e) => {
                setloginId(e.target.value);
                if (loginError) setLoginError(''); // 입력 시 에러 초기화
              }}
              placeholder="아이디를 입력하세요"
              style={{
                width: '100%',
                padding: '16px',
                border: '1px solid #d1d5db',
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
                (e.target as HTMLElement).style.borderColor = '#d1d5db';
                (e.target as HTMLElement).style.boxShadow = 'none';
              }}
            />
          </div>

          <div>
            <input
              id="pw"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (loginError) setLoginError(''); // 입력 시 에러 초기화
              }}
              placeholder="비밀번호를 입력하세요"
              style={{
                width: '100%',
                padding: '16px',
                border: '1px solid #d1d5db',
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
                (e.target as HTMLElement).style.borderColor = '#d1d5db';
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
              <span style={{ fontSize: '14px', color: '#6b7280' }}>아이디 저장</span>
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
              <span style={{ fontSize: '14px', color: '#6b7280' }}>자동 로그인</span>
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
              backgroundColor: '#2563eb',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'background-color 0.2s, transform 0.2s'
            }}
            onMouseOver={(e) => {
              (e.target as HTMLElement).style.backgroundColor = '#1d4ed8';
              (e.target as HTMLElement).style.transform = 'translateY(-1px)';
            }}
            onMouseOut={(e) => {
              (e.target as HTMLElement).style.backgroundColor = '#2563eb';
              (e.target as HTMLElement).style.transform = 'translateY(0)';
            }}
          >
            로그인
          </button>
        </form>

        {/* 구분선 */}
        <div style={{ position: 'relative', margin: '32px 0' }}>
          <div style={{
            position: 'absolute',
            top: '50%',
            left: 0,
            right: 0,
            height: '1px',
            backgroundColor: '#e5e7eb'
          }}></div>
          <div style={{
            position: 'relative',
            display: 'flex',
            justifyContent: 'center',
            fontSize: '14px'
          }}>
            {/* <span style={{
              padding: '0 16px',
              backgroundColor: '#ffffff',
              color: '#6b7280'
            }}>또는</span> */}
          </div>
        </div>

        {/* 소셜 로그인 버튼들 */}
        {/* <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <button style={{
            width: '100%',
            padding: '16px 32px',
            borderRadius: '12px',
            border: '2px solid #e5e7eb',
            fontWeight: '500',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            backgroundColor: '#ffffff',
            cursor: 'pointer'
          }}
          onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
          onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#ffffff'}
          >
            <span style={{ fontSize: '24px' }}>🍎</span>
            <span>Apple로 계속하기</span>
          </button>
          <button style={{
            width: '100%',
            padding: '16px 32px',
            borderRadius: '12px',
            border: '2px solid #e5e7eb',
            fontWeight: '500',
            transition: 'all 0.2s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            backgroundColor: '#ffffff',
            cursor: 'pointer'
          }}
          onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
          onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#ffffff'}
          >
            <span style={{ fontSize: '24px' }}>📱</span>
            <span>카카오로 계속하기</span>
          </button>
        </div> */}

        {/* 하단 링크들 */}
        <div style={{
          marginTop: '48px',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '24px',
            fontSize: '14px'
          }}>
            <button
              onClick={() => navigate('/find-id')}
              style={{
                color: '#6b7280',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                transition: 'color 0.2s'
              }}
              onMouseOver={(e) => (e.target as HTMLElement).style.color = '#111827'}
              onMouseOut={(e) => (e.target as HTMLElement).style.color = '#6b7280'}
            >
              아이디 찾기
            </button>
            <span style={{ color: '#d1d5db' }}>|</span>
            <button
              onClick={() => navigate('/reset-password')}
              style={{
                color: '#6b7280',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                transition: 'color 0.2s'
              }}
              onMouseOver={(e) => (e.target as HTMLElement).style.color = '#111827'}
              onMouseOut={(e) => (e.target as HTMLElement).style.color = '#6b7280'}
            >
              비밀번호 재설정
            </button>
          </div>
          <div>
            <button
              onClick={() => navigate('/signup')}
              style={{
                color: '#111827',
                fontWeight: '600',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'none',
                transition: 'text-decoration 0.2s'
              }}
              onMouseOver={(e) => (e.target as HTMLElement).style.textDecoration = 'underline'}
              onMouseOut={(e) => (e.target as HTMLElement).style.textDecoration = 'none'}
            >
              회원가입
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LogInPage;