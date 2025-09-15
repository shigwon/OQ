import React, { useState } from 'react';
import useAuthStore from '../stores/authStore';
import { useNavigate } from 'react-router-dom';

/** ✅ 한국 주소 데이터 */
const KOREA_ADDRESSES = {
  '서울특별시': ['강남구', '강동구', '강북구', '강서구', '관악구', '광진구', '구로구', '금천구', '노원구', '도봉구', '동대문구', '동작구', '마포구', '서대문구', '서초구', '성동구', '성북구', '송파구', '양천구', '영등포구', '용산구', '은평구', '종로구', '중구', '중랑구'],
  '부산광역시': ['강서구', '금정구', '기장군', '남구', '동구', '동래구', '부산진구', '북구', '사상구', '사하구', '서구', '수영구', '연제구', '영도구', '중구', '해운대구'],
  '대구광역시': ['남구', '달서구', '달성군', '동구', '북구', '서구', '수성구', '중구'],
  '인천광역시': ['강화군', '계양구', '미추홀구', '남동구', '동구', '부평구', '서구', '연수구', '옹진군', '중구'],
  '광주광역시': ['광산구', '남구', '동구', '북구', '서구'],
  '대전광역시': ['대덕구', '동구', '서구', '유성구', '중구'],
  '울산광역시': ['남구', '동구', '북구', '울주군', '중구'],
  '세종특별자치시': ['세종시'],
  '경기도': ['가평군', '고양시', '과천시', '광명시', '광주시', '구리시', '군포시', '김포시', '남양주시', '동두천시', '부천시', '성남시', '수원시', '시흥시', '안산시', '안성시', '안양시', '양주시', '양평군', '여주시', '연천군', '오산시', '용인시', '의왕시', '의정부시', '이천시', '파주시', '평택시', '포천시', '하남시', '화성시'],
  '강원도': ['강릉시', '고성군', '동해시', '삼척시', '속초시', '양구군', '양양군', '영월군', '원주시', '인제군', '정선군', '철원군', '춘천시', '태백시', '평창군', '홍천군', '횡성군', '화천군'],
  '충청북도': ['괴산군', '단양군', '보은군', '영동군', '옥천군', '음성군', '제천시', '증평군', '진천군', '청주시', '충주시'],
  '충청남도': ['계룡시', '공주시', '금산군', '논산시', '당진시', '보령시', '부여군', '서산시', '서천군', '아산시', '예산군', '천안시', '청양군', '태안군', '홍성군'],
  '전라북도': ['고창군', '군산시', '김제시', '남원시', '무주군', '부안군', '순창군', '완주군', '익산시', '임실군', '장수군', '전주시', '정읍시', '진안군'],
  '전라남도': ['강진군', '고흥군', '공암군', '광양시', '구례군', '나주시', '담양군', '목포시', '무안군', '보성군', '순천시', '신안군', '여수시', '영광군', '영암군', '완도군', '장성군', '장흥군', '진도군', '함평군', '해남군', '화순군'],
  '경상북도': ['경산시', '경주시', '고령군', '구미시', '군위군', '김천시', '문경시', '봉화군', '상주시', '성주군', '안동시', '영덕군', '영양군', '영주시', '영천시', '예천군', '울릉군', '울진군', '의성군', '청도군', '청송군', '칠곡군', '포항시'],
  '경상남도': ['거제시', '거창군', '고성군', '김해시', '남해군', '밀양시', '사천시', '산청군', '양산시', '의령군', '진주시', '창녕군', '창원시', '통영시', '하동군', '함안군', '함양군', '합천군'],
  '제주특별자치도': ['서귀포시', '제주시']
};

const Signup = () => {
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [nickName, setNickname] = useState('');
  const [name, setName] = useState('');
  const [birth, setBirth] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [displayPhone, setDisplayPhone] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [detailAddress, setDetailAddress] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER' | ''>('');
  const [showVerificationInput, setShowVerificationInput] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const navigate = useNavigate();

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;

  /** ✅ 전화번호 포맷팅 함수 */
  const formatPhoneNumber = (value: string) => {
    // 숫자만 추출
    const numbers = value.replace(/\D/g, '');

    // 최대 11자리까지만 허용
    const trimmed = numbers.slice(0, 11);

    // 하이픈 자동 추가
    if (trimmed.length <= 3) {
      return trimmed;
    } else if (trimmed.length <= 7) {
      return `${trimmed.slice(0, 3)}-${trimmed.slice(3)}`;
    } else {
      return `${trimmed.slice(0, 3)}-${trimmed.slice(3, 7)}-${trimmed.slice(7)}`;
    }
  };

  /** ✅ 전화번호 입력 핸들러 */
  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneNumber(e.target.value);
    setDisplayPhone(formatted);
    // 백엔드로는 하이픈이 있는 형식으로 전송
    setPhone(formatted);
  };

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
      // 주소 합치기
      const fullAddress = detailAddress
        ? `${selectedCity} ${selectedDistrict} ${detailAddress}`
        : `${selectedCity} ${selectedDistrict}`;

      const userData = {
        loginId, password, passwordConfirm, nickName, name,
        birth, email, phone: phone.replace(/-/g, ''), address: fullAddress, gender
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
      setDisplayPhone('');
      setSelectedCity('');
      setSelectedDistrict('');
      setDetailAddress('');
      setGender('');
      setShowVerificationInput(false);
      setVerificationCode('');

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

          <input
            type="tel"
            placeholder="전화번호 (010-1234-5678)"
            value={displayPhone}
            onChange={handlePhoneChange}
            maxLength={13}
            required
            className="block w-full px-3 py-2 border-b border-gray-300"
          />
          {/* 주소 선택 - 시/도 */}
          <select
            value={selectedCity}
            onChange={(e) => {
              setSelectedCity(e.target.value);
              setSelectedDistrict(''); // 시/도 변경 시 구/군 초기화
            }}
            required
            className="block w-full px-3 py-2 border-b border-gray-300 text-gray-500"
          >
            <option value="" disabled>시/도 선택</option>
            {Object.keys(KOREA_ADDRESSES).map(city => (
              <option key={city} value={city}>{city}</option>
            ))}
          </select>

          {/* 주소 선택 - 구/군 */}
          {selectedCity && (
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              required
              className="block w-full px-3 py-2 border-b border-gray-300 text-gray-500"
            >
              <option value="" disabled>구/군 선택</option>
              {KOREA_ADDRESSES[selectedCity as keyof typeof KOREA_ADDRESSES].map(district => (
                <option key={district} value={district}>{district}</option>
              ))}
            </select>
          )}

          {/* 상세 주소 (선택사항) */}
          {selectedDistrict && (
            <input
              type="text"
              placeholder="상세 주소 (선택사항)"
              value={detailAddress}
              onChange={(e) => setDetailAddress(e.target.value)}
              className="block w-full px-3 py-2 border-b border-gray-300"
            />
          )}

          {/* gender enum */}
          <select value={gender} onChange={(e) => setGender(e.target.value as 'MALE' | 'FEMALE' | 'OTHER' | '')} required className="block w-full px-3 py-2 border-b border-gray-300 text-gray-500">
            <option value="" disabled>성별 선택</option>
            <option value="MALE">남성</option>
            <option value="FEMALE">여성</option>
            <option value="OTHER">기타</option>
          </select>


          <button type="submit" disabled={isSubmitting} className="w-full py-2 px-4 text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50">
            {isSubmitting ? '회원가입 중...' : '회원가입'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Signup;
