import {useEffect, useState} from 'react';
import { useNavigate } from 'react-router-dom';

const LogInPage = () => {
  const [loginId, setloginId] = useState("");
  const [password, setPassword] = useState("");
  const [rememberLoginId, setRememberLoginId] = useState(false);
  const [autoLogin, setAutoLogin] = useState(false);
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

    try {
        const response = await fetch(`${BASE_URL}/api/users/login`, {
            method : 'POST',
            headers: {'Content-Type':'application/json'},
            body: JSON.stringify({loginId, password})
        });

        if(!response.ok){
            const errorData = await response.json();
            throw new Error(errorData.message || '로그인에 실패하였습니다.');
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

    } catch (err) {
        console.error('로그인 실패', err);
    }


    console.log("ID:", loginId, "PW:", password);
    // 실제 로그인 API 연동 부분
  };

  return (
    <div className="min-h-screen bg-white dark:bg-dark-bg flex flex-col">
      {/* 모바일 헤더 */}
      <div className="header flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="touch-target flex items-center justify-center">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-lg font-semibold">로그인</h1>
        <div className="w-10"></div>
      </div>

      {/* 메인 콘텐츠 */}
      <div className="flex-1 px-6 py-8 max-w-md mx-auto w-full">
        {/* 로고 또는 브랜드 이미지 영역 */}
        <div className="text-center mb-12 mt-8">
          <div className="w-24 h-24 bg-gradient-to-br from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 rounded-3xl mx-auto mb-6 flex items-center justify-center">
            <span className="text-white dark:text-black text-3xl font-bold">F</span>
          </div>
          <h2 className="text-2xl font-bold mb-2">Fashion Forward</h2>
          <p className="text-gray-500 dark:text-gray-400">
            당신만의 스타일을 찾아보세요
          </p>
        </div>

        {/* 로그인 폼 */}
        <form onSubmit={handleLogin} className="space-y-5">
          <div className="space-y-2">
            <input
              id="id"
              type="text"
              value={loginId}
              onChange={(e) => setloginId(e.target.value)}
              placeholder="아이디를 입력하세요"
              className="input-field"
            />
          </div>

          <div className="space-y-2">
            <input
              id="pw"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호를 입력하세요"
              className="input-field"
            />
          </div>

          <div className="flex justify-between items-center">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberLoginId}
                onChange={(e) => setRememberLoginId(e.target.checked)}
                className="w-5 h-5 rounded border-gray-300 text-black focus:ring-black dark:bg-gray-800 dark:border-gray-600"
              />
              <span className="text-sm text-gray-600 dark:text-gray-400">아이디 저장</span>
            </label>
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={autoLogin}
                onChange={(e) => setAutoLogin(e.target.checked)}
                className="w-5 h-5 rounded border-gray-300 text-black focus:ring-black dark:bg-gray-800 dark:border-gray-600"
              />
              <span className="text-sm text-gray-600 dark:text-gray-400">자동 로그인</span>
            </label>
          </div>

          <button
            type="submit"
            className="btn-primary w-full"
          >
            로그인
          </button>
        </form>

        {/* 구분선 */}
        <div className="relative my-8">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200 dark:border-gray-700"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white dark:bg-dark-bg text-gray-500">또는</span>
          </div>
        </div>

        {/* 소셜 로그인 버튼들 */}
        <div className="space-y-3">
          <button className="w-full py-4 px-8 rounded-2xl border-2 border-gray-200 dark:border-gray-700 font-medium transition-all duration-200 hover:bg-gray-50 dark:hover:bg-gray-900 flex items-center justify-center space-x-3">
            <span className="text-2xl">🍎</span>
            <span>Apple로 계속하기</span>
          </button>
          <button className="w-full py-4 px-8 rounded-2xl border-2 border-gray-200 dark:border-gray-700 font-medium transition-all duration-200 hover:bg-gray-50 dark:hover:bg-gray-900 flex items-center justify-center space-x-3">
            <span className="text-2xl">📱</span>
            <span>카카오로 계속하기</span>
          </button>
        </div>

        {/* 하단 링크들 */}
        <div className="mt-12 text-center space-y-3">
          <div className="flex justify-center items-center space-x-6 text-sm">
            <button
              onClick={() => navigate('/find-id')}
              className="text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
            >
              아이디 찾기
            </button>
            <span className="text-gray-300 dark:text-gray-600">|</span>
            <button
              onClick={() => navigate('/reset-password')}
              className="text-gray-500 dark:text-gray-400 hover:text-black dark:hover:text-white transition-colors"
            >
              비밀번호 재설정
            </button>
          </div>
          <div>
            <button
              onClick={() => navigate('/signup')}
              className="text-black dark:text-white font-semibold hover:underline"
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