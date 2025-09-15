import React, { useState } from 'react';
import useAuthStore from '../stores/authStore';
import { useNavigate } from 'react-router-dom';

const Signup = () => {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [nickName, setNickname] = useState('');
  const [name, setName] = useState('');
  const [birth, setBirth] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER' | ''>('');
  const [modelImg, setModelImg] = useState(''); // URL string
  const [showVerificationInput, setShowVerificationInput] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const navigate = useNavigate();

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;

  const { 
    isEmailVerified, isSubmitting, error, 
    setIsEmailVerified, setSubmitting, setError, resetUIState, login 
  } = useAuthStore();

  /** ✅ 입력값 검증 */
  const validateForm = () => {
    setError(null);
    if (!loginId || !password || !passwordConfirm || !nickName || !email) {
      setError('모든 필수 필드를 입력해주세요.');
      return false;
    }
    if (password !== passwordConfirm) {
      setError('비밀번호와 비밀번호 확인이 일치하지 않습니다.');
      return false;
    }
    if (!isEmailVerified) {
      setError('이메일 인증을 완료해주세요.');
      return false;
    }
    return true;
  };

  /** ✅ 이메일 인증 코드 발송 */
  const handleEmailVerification = async () => {
    if (!email) {
      setError('이메일 주소를 입력해주세요.');
      return;
    }
    setError(null);
    console.log(`${BASE_URL}/api/users/email/send?email=${email}&type=SIGNUP`)
    console.log(BASE_URL)
        
    try {
      const response = await fetch(`${BASE_URL}/api/users/email/send?email=${email}&type=SIGNUP`, {
        method: 'POST',
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || '이메일 발송에 실패했습니다.');
      }

      const data = await response.text();
      console.log('API 응답 (텍스트):', data);

      setShowVerificationInput(true);
      alert('이메일로 인증코드가 발송되었습니다.');
    } catch (err) {
      console.error('이메일 발송 오류', err);
      setError('이메일 발송에 실패했습니다. 다시 시도해주세요.');
      setShowVerificationInput(false);
    }
  };

  /** ✅ 이메일 인증 코드 검증 */
  const handleCodeVerification = async () => {
    if (!verificationCode) {
      setError('인증번호를 입력해주세요');
      return;
    }
    setError(null);

    try {
      const response = await fetch(`${BASE_URL}/api/users/email/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, verificationCode }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || '인증번호가 일치하지 않습니다.');
      }

      const data = await response.text();
      console.log('API 응답 (텍스트):', data);

      setIsEmailVerified(true);
      setShowVerificationInput(false);
      setError(null);
      alert('이메일 인증이 완료되었습니다.');
    } catch (err) {
      console.error('인증번호 매칭실패', err);
      setError('인증번호 인증에 실패했습니다. 다시 시도해주세요.');
      setIsEmailVerified(false);
      setShowVerificationInput(true);
    }
  };

  /** ✅ 회원가입 제출 */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const userData = { 
        loginId, password, passwordConfirm, nickName, name, 
        birth, email, phone, address, gender, modelImg 
      };

      const signupResponse = await fetch(`${BASE_URL}/api/users/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });

      console.log(userData)

      if (!signupResponse.ok) {
        const errorData = await signupResponse.json();
        console.log(userData)
        throw new Error(errorData.message || '회원가입에 실패했습니다.');
      }

      // 회원가입 성공 후 자동 로그인
      const loginResponse = await fetch(`${BASE_URL}/api/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginId, password }),
      });

      if (!loginResponse.ok) {
        const errorData = await loginResponse.json();
        throw new Error(errorData.message || '로그인에 실패했습니다.');
      }

      const authData = await loginResponse.json();

      login(authData);
      localStorage.setItem('accessToken', authData.accessToken);
      localStorage.setItem('refreshToken', authData.refreshToken);
      localStorage.setItem('user', JSON.stringify(authData.user));

      console.log('회원가입 및 자동 로그인 성공!', authData);

      resetUIState();
      setLoginId('');
      setPassword('');
      setPasswordConfirm('');
      setNickname('');
      setName('');
      setBirth('');
      setEmail('');
      setPhone('');
      setAddress('');
      setGender('');
      setModelImg('');
      setShowVerificationInput(false);
      setVerificationCode('');

      alert('회원가입이 완료되어 자동으로 로그인되었습니다!');
      navigate('/survey');
    } catch (err: any) {
        
      console.error('회원가입 오류:', err);
      setError(err.message || '회원가입 실패. 다시 시도해주세요.');
    } finally {
      setSubmitting(false);
    }
  };

  /** ✅ 렌더링 */
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-lg shadow-lg">
        <h2 className="text-3xl font-bold text-center text-gray-900">회원가입</h2>
        <form className="mt-8 space-y-4" onSubmit={handleSubmit}>
          {error && <div className="text-sm text-red-500 text-center">{error}</div>}

          <input type="text" placeholder="아이디" value={loginId} onChange={(e) => setLoginId(e.target.value)} required className="block w-full px-3 py-2 border-b border-gray-300" />
          <input type="password" placeholder="비밀번호" value={password} onChange={(e) => setPassword(e.target.value)} required className="block w-full px-3 py-2 border-b border-gray-300" />
          <input type="password" placeholder="비밀번호 확인" value={passwordConfirm} onChange={(e) => setPasswordConfirm(e.target.value)} required className="block w-full px-3 py-2 border-b border-gray-300" />
          <input type="text" placeholder="닉네임" value={nickName} onChange={(e) => setNickname(e.target.value)} required className="block w-full px-3 py-2 border-b border-gray-300" />
          <input type="text" placeholder="이름" value={name} onChange={(e) => setName(e.target.value)} required className="block w-full px-3 py-2 border-b border-gray-300" />
          <input type="date" value={birth} onChange={(e) => setBirth(e.target.value)} required className="block w-full px-3 py-2 border-b border-gray-300" />

          {/* 이메일 + 인증 버튼 */}
          <div className="flex items-center space-x-2">
            <input type="email" placeholder="이메일" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isEmailVerified} required className="flex-grow block px-3 py-2 border-b border-gray-300" />
            <button type="button" onClick={handleEmailVerification} disabled={isEmailVerified || !email} className="px-4 py-2 text-sm font-medium text-white bg-indigo-500 rounded-md hover:bg-indigo-600 disabled:opacity-50">
              {isEmailVerified ? '인증 완료' : '이메일 인증'}
            </button>
          </div>

          {showVerificationInput && !isEmailVerified && (
            <div className="flex items-center space-x-2">
              <input type="text" placeholder="인증 코드 입력" value={verificationCode} onChange={(e) => setVerificationCode(e.target.value)} required className="flex-grow block px-3 py-2 border-b border-gray-300" />
              <button type="button" onClick={handleCodeVerification} className="px-4 py-2 text-sm font-medium text-white bg-green-500 rounded-md hover:bg-green-600">인증</button>
            </div>
          )}

          <input type="tel" placeholder="전화번호" value={phone} onChange={(e) => setPhone(e.target.value)} required className="block w-full px-3 py-2 border-b border-gray-300" />
          <input type="text" placeholder="주소" value={address} onChange={(e) => setAddress(e.target.value)} required className="block w-full px-3 py-2 border-b border-gray-300" />

          {/* gender enum */}
          <select value={gender} onChange={(e) => setGender(e.target.value as 'MALE' | 'FEMALE' | 'OTHER' | '')} required className="block w-full px-3 py-2 border-b border-gray-300 text-gray-500">
            <option value="" disabled>성별 선택</option>
            <option value="MALE">남성</option>
            <option value="FEMALE">여성</option>
            <option value="OTHER">기타</option>
          </select>

          {/* modelImg (URL 입력) */}
          <input type="text" placeholder="프로필 이미지 URL" value={modelImg} onChange={(e) => setModelImg(e.target.value)} className="block w-full px-3 py-2 border-b border-gray-300" />

          <button type="submit" disabled={isSubmitting} className="w-full py-2 px-4 text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50">
            {isSubmitting ? '회원가입 중...' : '회원가입'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Signup;
