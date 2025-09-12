import {useEffect, useState} from 'react';
import { useNavigate } from 'react-router-dom';

const LogInPage = () => {
  const [loginId, setloginId] = useState("");
  const [password, setPassword] = useState("");
  const BASE_URL = import.meta.env.VITE_API_BASE_URL
  const navigate = useNavigate();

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

        navigate('/main');

    } catch (err) {
        console.error('로그인 실패', err);
    }


    console.log("ID:", loginId, "PW:", password);
    // 실제 로그인 API 연동 부분
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-200">
      <div className="bg-white w-[400px] rounded-xl shadow-lg p-8 relative">
        {/* 뒤로가기 아이콘 */}
        <button className="absolute top-6 right-6 text-gray-600 hover:text-black">
          ←
        </button>

        {/* 제목 */}
        <h1 className="text-xl font-bold mb-2">로그인</h1>
        <p className="text-sm text-gray-500 mb-6">
          에이전트의 사용을 위해 로그인해주세요.
        </p>

        {/* 로그인 폼 */}
        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label htmlFor="id" className="block text-sm text-gray-600 mb-1">
              ID
            </label>
            <input
              id="id"
              type="text"
              value={loginId}
              onChange={(e) => setloginId(e.target.value)}
              className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400"
            />
          </div>

          <div>
            <label htmlFor="pw" className="block text-sm text-gray-600 mb-1">
              PW
            </label>
            <input
              id="pw"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-400"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-[#3E302A] text-white py-3 rounded-md font-semibold hover:bg-[#2d221e] transition"
          >
            Login In
          </button>
        </form>

        {/* 아이디/비밀번호 찾기 및 회원가입 링크 */}
        <div className="mt-6 flex justify-between text-sm">
          <div className="flex gap-4">
            <button
              onClick={() => navigate('/find-id')}
              className="text-gray-600 hover:text-gray-900 hover:underline"
            >
              아이디 찾기
            </button>
            <span className="text-gray-400">|</span>
            <button
              onClick={() => navigate('/reset-password')}
              className="text-gray-600 hover:text-gray-900 hover:underline"
            >
              비밀번호 찾기
            </button>
          </div>
          <button
            onClick={() => navigate('/signup')}
            className="text-[#3E302A] hover:underline font-medium"
          >
            회원가입
          </button>
        </div>
      </div>
    </div>
  );
}

export default LogInPage;