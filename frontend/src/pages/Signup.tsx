import React, { useState, useEffect } from 'react';
import useAuthStore from '../stores/authStore';
import { useNavigate } from 'react-router-dom';
import OQ_Logo from '../assets/logos/OQ_Logo_2.png';
import LoginImage from '../assets/source/로그인이미지.png';
import { useCapsLock } from '../hooks/useCapsLock';
import CapsLockWarning from '../components/common/CapsLockWarning';

// CSS for hiding scrollbar and responsive design
const styles = `
  .signup-container {
    min-height: 100vh;
    background-color: #ffffff;
    display: flex;
    flex-direction: row;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    overflow: hidden;
  }

  .signup-container input {
    color: #111827 !important;
  }

  .signup-container input::placeholder {
    color: #6b7280 !important;
  }

  .signup-container select {
    color: #111827 !important;
  }

  .signup-form-section {
    width: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 20px;
    background-color: #023534;
  }

  .signup-form-card {
    width: 100%;
    max-width: 400px;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: center;
    padding: 30px 25px;
    background-color: #ffffff;
    border-radius: 20px;
    box-shadow: 0 3px 15px rgba(0, 0, 0, 0.1);
    max-height: 90vh;
    overflow-y: auto;
    position: relative;
    scrollbar-width: thin;
    scrollbar-color: rgba(16, 185, 129, 0.3) transparent;
  }

  .signup-form-card::-webkit-scrollbar {
    width: 6px;
  }

  .signup-form-card::-webkit-scrollbar-track {
    background: transparent;
  }

  .signup-form-card::-webkit-scrollbar-thumb {
    background-color: rgba(16, 185, 129, 0.3);
    border-radius: 3px;
  }

  .signup-form-card::-webkit-scrollbar-thumb:hover {
    background-color: rgba(16, 185, 129, 0.5);
  }

  .signup-image-section {
    width: 50%;
    background-image: url(${LoginImage});
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    position: relative;
    height: 100vh;
  }

  @media (max-width: 768px) {
    .signup-container {
      flex-direction: column;
      background-color: #050635;
    }

    .signup-form-section {
      width: 100%;
      order: 2;
      padding: 20px;
      min-height: calc(100vh - 300px);
    }

    .signup-image-section {
      width: 100%;
      height: 300px;
      order: 1;
      margin: 0;
    }

    .signup-form-card {
      max-height: none;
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
  const [emailError, setEmailError] = useState('');
  const [nicknameError, setNicknameError] = useState('');
  const [loginIdError, setLoginIdError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [birthError, setBirthError] = useState('');
  const [isEmailSending, setIsEmailSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [passwordConfirmFocused, setPasswordConfirmFocused] = useState(false);
  const capsLockOn = useCapsLock();
  const navigate = useNavigate();

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;

  // 닉네임 실시간 중복 검사 (디바운싱)
  useEffect(() => {
    if (!nickName) {
      setNicknameError('');
      return;
    }

    const timeoutId = setTimeout(() => {
      checkNicknameDuplicate(nickName);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [nickName]);

  // ID 실시간 중복 검사 (디바운싱)
  useEffect(() => {
    if (!loginId) {
      setLoginIdError('');
      return;
    }

    const timeoutId = setTimeout(() => {
      checkLoginIdDuplicate(loginId);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [loginId]);

  // 타이머 관리
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (timeRemaining > 0) {
      interval = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            setShowVerificationInput(false);
            setEmailSent(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timeRemaining]);

  // 시간 포맧 함수 (분:초)
  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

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

  /** 비밀번호 유효성 검사 (백엔드 규칙에 맞춤) */
  const validatePassword = (pwd: string): string => {
    if (pwd.length < 8) {
      return '비밀번호는 8자리 이상이어야 합니다.';
    }
    // 백엔드 패턴: 소문자, 숫자, 특수문자 필수
    if (!/(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&])/.test(pwd)) {
      return '비밀번호는 소문자, 숫자, 특수문자(@$!%*?&)를 포함해야 합니다.';
    }
    return '';
  };

  /** 비밀번호 요구사항 체크 (백엔드 규칙에 맞춤) */
  const getPasswordRequirements = (pwd: string, confirmPwd: string) => {
    return {
      length: pwd.length >= 8,
      lowercase: /(?=.*[a-z])/.test(pwd),
      number: /(?=.*\d)/.test(pwd),
      specialChar: /(?=.*[@$!%*?&])/.test(pwd),
      match: pwd !== '' && confirmPwd !== '' && pwd === confirmPwd
    };
  };

  /** 생년월일 유효성 검사 */
  const validateBirth = (birthDate: string): string => {
    if (!birthDate) return '';

    const today = new Date();
    const birth = new Date(birthDate);

    if (birth >= today) {
      return '생년월일은 오늘 이전 날짜여야 합니다.';
    }

    const currentYear = today.getFullYear();
    const birthYear = birth.getFullYear();

    // 1900년 이후만 허용
    if (birthYear < 1900) {
      return '1900년 이후 날짜를 입력해주세요.';
    }

    // 120세 초과 방지
    const age = currentYear - birthYear;
    if (age > 120) {
      return '올바른 생년월일을 입력해주세요.';
    }

    return '';
  };

  /** 입력값 검증 */
  const validateForm = () => {
    setError(null);
    setPasswordError('');

    if (!loginId || !password || !passwordConfirm || !nickName || !email) {
      setError('모든 필수 필드를 입력해주세요.');
      return false;
    }

    // 비밀번호 유효성 검사
    const pwdError = validatePassword(password);
    if (pwdError) {
      setPasswordError(pwdError);
      return false;
    }

    // 생년월일 유효성 검사
    const birthErr = validateBirth(birth);
    if (birthErr) {
      setBirthError(birthErr);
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

    if (nicknameError) {
      setError('닉네임을 확인해주세요.');
      return false;
    }

    if (loginIdError) {
      setError('아이디를 확인해주세요.');
      return false;
    }

    if (emailError) {
      setError('이메일을 확인해주세요.');
      return false;
    }

    return true;
  };

  /** 이메일 인증 코드 발송 */
  const handleEmailVerification = async () => {
    if (!email) {
      setEmailError('이메일 주소를 입력해주세요.');
      return;
    }
    setEmailError('');
    setError(null);
    setIsEmailSending(true);

    try {
      // 1. 먼저 이메일 중복 확인
      const checkResponse = await fetch(`${BASE_URL}/api/users/check-email?email=${encodeURIComponent(email)}`, {
        method: 'GET',
      });

      if (!checkResponse.ok) {
        if (checkResponse.status === 409) {
          setEmailError('이미 사용 중인 이메일입니다.');
          return;
        } else {
          setEmailError('이메일 확인 중 오류가 발생했습니다.');
          return;
        }
      }

      // 2. 중복이 아니면 인증 메일 발송
      const response = await fetch(`${BASE_URL}/api/users/email/send?email=${email}&type=SIGNUP`, {
        method: 'POST',
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          throw new Error(errorText || '이메일 발송에 실패했습니다.');
        }
        throw new Error(errorData.message || '이메일 발송에 실패했습니다.');
      }

      const data = await response.text();
      console.log('API 응답 (텍스트):', data);

      setShowVerificationInput(true);
      setEmailSent(true);
      setTimeRemaining(300); // 5분 = 300초
      setEmailError('');
    } catch (err) {
      console.error('이메일 발송 오류', err);
      setEmailError((err as Error).message || '이메일 발송에 실패했습니다. 다시 시도해주세요.');
      setShowVerificationInput(false);
      setEmailSent(false);
      setTimeRemaining(0);
    } finally {
      setIsEmailSending(false);
    }
  };

  /** 닉네임 중복 검사 */
  const checkNicknameDuplicate = async (nickname: string) => {
    if (!nickname || nickname.length < 2) {
      setNicknameError('');
      return;
    }

    try {
      const response = await fetch(`${BASE_URL}/api/users/check-nickname?nickname=${encodeURIComponent(nickname)}`, {
        method: 'GET',
      });

      if (!response.ok) {
        if (response.status === 409) {
          setNicknameError('이미 사용 중인 닉네임입니다.');
        } else {
          setNicknameError('닉네임 확인 중 오류가 발생했습니다.');
        }
      } else {
        setNicknameError('');
      }
    } catch (err) {
      console.error('닉네임 중복 검사 오류', err);
      setNicknameError('');
    }
  };

  /** ID 중복 검사 */
  const checkLoginIdDuplicate = async (id: string) => {
    if (!id || id.length < 2) {
      setLoginIdError('');
      return;
    }

    try {
      const response = await fetch(`${BASE_URL}/api/users/check-loginid?loginId=${encodeURIComponent(id)}`, {
        method: 'GET',
      });

      if (!response.ok) {
        if (response.status === 409) {
          setLoginIdError('이미 사용 중인 아이디입니다.');
        } else {
          setLoginIdError('아이디 확인 중 오류가 발생했습니다.');
        }
      } else {
        setLoginIdError('');
      }
    } catch (err) {
      console.error('아이디 중복 검사 오류', err);
      setLoginIdError('');
    }
  };

  /** 이메일 인증 코드 검증 */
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

  /** 회원가입 제출 */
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
        birth, email, phone: phone, address: fullAddress, gender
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

        // 중복 에러 처리
        if (signupResponse.status === 409) {
          if (errorData.error === 'DUPLICATE_USER') {
            setEmailError('이미 사용 중인 이메일입니다.');
            return;
          } else if (errorData.message && errorData.message.includes('아이디')) {
            setLoginIdError('이미 사용 중인 아이디입니다.');
            return;
          } else if (errorData.message && errorData.message.includes('닉네임')) {
            setNicknameError('이미 사용 중인 닉네임입니다.');
            return;
          }
        }

        // 400 에러 (입력 데이터 검증 실패)인 경우 구체적인 메시지 표시
        if (signupResponse.status === 400) {
          if (errorData.message && errorData.message.includes('비밀번호')) {
            setPasswordError(errorData.message);
            return;
          }
          // 기타 필드별 에러 처리 가능
          throw new Error(errorData.message || '입력하신 정보를 다시 확인해주세요.');
        }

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
      setError((err as Error).message || '회원가입 실패. 다시 시도해주세요.');
    } finally {
      setSubmitting(false);
    }
  };

  /** 렌더링 */
  return (
    <div className="signup-container">
      {/* 왼쪽 영역 (50%) */}
      <div className="signup-form-section">
        {/* 회원가입 카드 */}
        <div className="signup-form-card">
        {/* 로고 영역 */}
        <div style={{ textAlign: 'center', marginBottom: '30px', flexShrink: 0 }}>
          <div style={{
            width: '80px',
            height: '60px',
            background: '#ffffff',
            borderRadius: '12px',
            margin: '0 auto 15px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
          }}>
            <img src={OQ_Logo} alt="OQ Logo" style={{ width: '55px', height: '40px' }} />
          </div>

          <p style={{
            color: '#050635',
            fontSize: '14px',
            margin: 0,
            fontWeight: '500',
            wordBreak: 'keep-all',
            whiteSpace: 'nowrap'
          }}>
            Join Our Fashion Curation Service! :)
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', flex: 1 }}>
          {/* 이메일 + 인증 버튼 */}
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="email"
              placeholder="이메일"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(''); // 입력 시 에러 초기화
              }}
              disabled={isEmailVerified}
              required
              style={{
                flex: 1,
                padding: '12px 16px',
                border: '2px solid #e5e7eb',
                borderRadius: '10px',
                fontSize: '14px',
                backgroundColor: isEmailVerified ? '#f9fafb' : '#ffffff',
                color: '#111827',
                outline: 'none',
                transition: 'border-color 0.2s, box-shadow 0.2s'
              }}
              onFocus={(e) => {
                if (!isEmailVerified) {
                  (e.target as HTMLElement).style.borderColor = '#10b981';
                  (e.target as HTMLElement).style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.2)';
                }
              }}
              onBlur={(e) => {
                (e.target as HTMLElement).style.borderColor = '#e5e7eb';
                (e.target as HTMLElement).style.boxShadow = 'none';
              }}
            />
            <button
              type="button"
              onClick={handleEmailVerification}
              disabled={isEmailVerified || !email || isEmailSending}
              style={{
                padding: '12px 16px',
                fontSize: '12px',
                fontWeight: '600',
                color: 'white',
                backgroundColor: isEmailVerified ? '#10b981' : (isEmailSending ? '#9ca3af' : '#1f2937'),
                border: 'none',
                borderRadius: '10px',
                cursor: isEmailVerified || !email || isEmailSending ? 'not-allowed' : 'pointer',
                opacity: isEmailVerified || !email || isEmailSending ? 0.6 : 1,
                transition: 'background-color 0.2s',
                minWidth: '90px'
              }}
              onMouseOver={(e) => {
                if (!isEmailVerified && email && !isEmailSending) {
                  (e.target as HTMLElement).style.backgroundColor = '#111827';
                }
              }}
              onMouseOut={(e) => {
                if (!isEmailVerified && email && !isEmailSending) {
                  (e.target as HTMLElement).style.backgroundColor = '#1f2937';
                }
              }}
            >
              {isEmailVerified ? '인증 완료' : (isEmailSending ? '발송 중...' : (emailSent ? '재전송' : '이메일 인증'))}
            </button>
          </div>

          {/* 이메일 에러 메시지 */}
          {emailError && (
            <div style={{
              fontSize: '12px',
              color: '#dc2626',
              marginTop: '4px',
              marginLeft: '4px'
            }}>
              {emailError}
            </div>
          )}

          {showVerificationInput && !isEmailVerified && (
            <>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                type="text"
                placeholder="인증 코드 입력"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                required
                style={{
                  flex: 1,
                  padding: '16px 20px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '12px',
                  fontSize: '16px',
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
              <button
                type="button"
                onClick={handleCodeVerification}
                style={{
                  padding: '12px 16px',
                  fontSize: '12px',
                  fontWeight: '600',
                  color: 'white',
                  backgroundColor: '#10b981',
                  border: 'none',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s'
                }}
                onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#059669'}
                onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#10b981'}
              >
                인증
              </button>
              </div>

              {/* 타이머 표시 */}
              {timeRemaining > 0 && (
                <div style={{
                  fontSize: '12px',
                  color: timeRemaining <= 60 ? '#dc2626' : '#6b7280',
                  textAlign: 'center',
                  marginTop: '4px'
                }}>
                  남은 시간: {formatTime(timeRemaining)}
                </div>
              )}
            </>
          )}

          <input
            type="text"
            placeholder="아이디"
            value={loginId}
            onChange={(e) => {
              setLoginId(e.target.value);
              if (loginIdError) setLoginIdError(''); // 입력 시 에러 초기화
            }}
            required
            style={{
              width: '100%',
              padding: '12px 16px',
              border: '2px solid #e5e7eb',
              borderRadius: '10px',
              fontSize: '14px',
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

          {/* 아이디 에러 메시지 */}
          {loginIdError && (
            <div style={{
              fontSize: '12px',
              color: '#dc2626',
              marginTop: '4px',
              marginLeft: '4px'
            }}>
              {loginIdError}
            </div>
          )}

          <div style={{ position: 'relative' }}>
            <input
              type="password"
              placeholder="비밀번호"
              value={password}
              onChange={(e) => {
                const value = e.target.value;
                setPassword(value);
                if (passwordError) setPasswordError(''); // 입력 시 에러 초기화

                // 실시간 비밀번호 검증
                if (value) {
                  const error = validatePassword(value);
                  setPasswordError(error);
                }
              }}
              required
              style={{
                width: '100%',
                padding: '12px 16px',
                border: '2px solid #e5e7eb',
                borderRadius: '10px',
                fontSize: '14px',
                backgroundColor: '#ffffff',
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

          {/* 비밀번호 요구사항 인디케이터 */}
          {password && (
            <div style={{
              marginTop: '8px',
              padding: '12px',
              backgroundColor: '#f9fafb',
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}>
              <div style={{ fontSize: '12px', fontWeight: '600', color: '#374151', marginBottom: '8px' }}>
                비밀번호 요구사항
              </div>
              {(() => {
                const requirements = getPasswordRequirements(password, passwordConfirm);
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '11px',
                      color: requirements.length ? '#16a34a' : '#dc2626'
                    }}>
                      <span>{requirements.length ? '✓' : '✗'}</span>
                      <span>8자리 이상</span>
                    </div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '11px',
                      color: requirements.lowercase ? '#16a34a' : '#dc2626'
                    }}>
                      <span>{requirements.lowercase ? '✓' : '✗'}</span>
                      <span>소문자 포함</span>
                    </div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '11px',
                      color: requirements.number ? '#16a34a' : '#dc2626'
                    }}>
                      <span>{requirements.number ? '✓' : '✗'}</span>
                      <span>숫자 포함</span>
                    </div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '11px',
                      color: requirements.specialChar ? '#16a34a' : '#dc2626'
                    }}>
                      <span>{requirements.specialChar ? '✓' : '✗'}</span>
                      <span>특수문자(@$!%*?&) 포함</span>
                    </div>
                    {passwordConfirm && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '11px',
                        color: requirements.match ? '#16a34a' : '#dc2626'
                      }}>
                        <span>{requirements.match ? '✓' : '✗'}</span>
                        <span>비밀번호 확인 일치</span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          <div style={{ position: 'relative' }}>
            <input
              type="password"
              placeholder="비밀번호 확인"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              required
              style={{
                width: '100%',
                padding: '12px 16px',
                border: '2px solid #e5e7eb',
                borderRadius: '10px',
                fontSize: '14px',
                backgroundColor: '#ffffff',
                outline: 'none',
                transition: 'border-color 0.2s, box-shadow 0.2s'
              }}
              onFocus={(e) => {
                setPasswordConfirmFocused(true);
                (e.target as HTMLElement).style.borderColor = '#10b981';
                (e.target as HTMLElement).style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.2)';
              }}
              onBlur={(e) => {
                setPasswordConfirmFocused(false);
                (e.target as HTMLElement).style.borderColor = '#e5e7eb';
                (e.target as HTMLElement).style.boxShadow = 'none';
              }}
            />
            <CapsLockWarning show={passwordConfirmFocused && capsLockOn} position="bottom" />
          </div>
          
          <input
            type="text"
            placeholder="닉네임"
            value={nickName}
            onChange={(e) => {
              setNickname(e.target.value);
              if (nicknameError) setNicknameError(''); // 입력 시 에러 초기화
            }}
            required
            style={{
              width: '100%',
              padding: '12px 16px',
              border: '2px solid #e5e7eb',
              borderRadius: '10px',
              fontSize: '14px',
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

          {/* 닉네임 에러 메시지 */}
          {nicknameError && (
            <div style={{
              fontSize: '12px',
              color: '#dc2626',
              marginTop: '4px',
              marginLeft: '4px'
            }}>
              {nicknameError}
            </div>
          )}

          <input
            type="text"
            placeholder="이름"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{
              width: '100%',
              padding: '12px 16px',
              border: '2px solid #e5e7eb',
              borderRadius: '10px',
              fontSize: '14px',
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

          <input
            type="date"
            value={birth}
            onChange={(e) => {
              const value = e.target.value;
              setBirth(value);
              if (birthError) setBirthError(''); // 입력 시 에러 초기화

              // 실시간 생년월일 검증
              if (value) {
                const error = validateBirth(value);
                setBirthError(error);
              }
            }}
            required
            style={{
              width: '100%',
              padding: '12px 16px',
              border: '2px solid #e5e7eb',
              borderRadius: '10px',
              fontSize: '14px',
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

          {/* 생년월일 에러 메시지 */}
          {birthError && (
            <div style={{
              fontSize: '12px',
              color: '#dc2626',
              marginTop: '4px',
              marginLeft: '4px'
            }}>
              {birthError}
            </div>
          )}

          <input
            type="tel"
            placeholder="전화번호 (010-1234-5678)"
            value={displayPhone}
            onChange={handlePhoneChange}
            maxLength={13}
            required
            style={{
              width: '100%',
              padding: '12px 16px',
              border: '2px solid #e5e7eb',
              borderRadius: '10px',
              fontSize: '14px',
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

          {/* 주소 선택 - 시/도 */}
          <select
            value={selectedCity}
            onChange={(e) => {
              setSelectedCity(e.target.value);
              setSelectedDistrict('');
            }}
            required
            style={{
              width: '100%',
              padding: '12px 16px',
              border: '2px solid #e5e7eb',
              borderRadius: '10px',
              fontSize: '14px',
              backgroundColor: '#ffffff',
              outline: 'none',
              color: selectedCity ? '#111827' : '#6b7280',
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
              style={{
                width: '100%',
                padding: '16px 20px',
                border: '2px solid #e5e7eb',
                borderRadius: '12px',
                fontSize: '16px',
                backgroundColor: '#ffffff',
                outline: 'none',
                color: selectedDistrict ? '#111827' : '#6b7280',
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
                (e.target as HTMLElement).style.borderColor = '#d1d5db';
                (e.target as HTMLElement).style.boxShadow = 'none';
              }}
            />
          )}

          {/* 성별 선택 */}
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value as 'MALE' | 'FEMALE' | 'OTHER' | '')}
            required
            style={{
              width: '100%',
              padding: '12px 16px',
              border: '2px solid #e5e7eb',
              borderRadius: '10px',
              fontSize: '14px',
              backgroundColor: '#ffffff',
              outline: 'none',
              color: gender ? '#111827' : '#6b7280',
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
          >
            <option value="" disabled>성별 선택</option>
            <option value="MALE">남성</option>
            <option value="FEMALE">여성</option>
            <option value="OTHER">선택 안함</option>
          </select>

          {error && (
            <div style={{
              padding: '12px',
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '8px',
              color: '#dc2626',
              fontSize: '14px',
              textAlign: 'center'
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              width: '100%',
              padding: '16px',
              backgroundColor: isSubmitting ? 'rgba(156, 163, 175, 0.5)' : 'rgba(16, 185, 129, 0.5)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '16px',
              fontWeight: '600',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              transition: 'background-color 0.2s, transform 0.2s, box-shadow 0.2s',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)',
              backdropFilter: 'blur(10px)',
              marginTop: '8px'
            }}
            onMouseOver={(e) => {
              if (!isSubmitting) {
                (e.target as HTMLElement).style.backgroundColor = 'rgba(5, 150, 105, 0.5)';
                (e.target as HTMLElement).style.transform = 'translateY(-2px)';
                (e.target as HTMLElement).style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.4)';
              }
            }}
            onMouseOut={(e) => {
              if (!isSubmitting) {
                (e.target as HTMLElement).style.backgroundColor = 'rgba(16, 185, 129, 0.5)';
                (e.target as HTMLElement).style.transform = 'translateY(0)';
                (e.target as HTMLElement).style.boxShadow = '0 4px 14px rgba(16, 185, 129, 0.3)';
              }
            }}
          >
            {isSubmitting ? '회원가입 중...' : 'Sign up'}
          </button>
        </form>

        {/* 로그인 링크 */}
        <div style={{
          textAlign: 'center',
          marginTop: '20px',
          width: '100%',
          flexShrink: 0,
          position: 'relative',
          zIndex: 1
        }}>
          <span style={{ color: '#050635', fontSize: '14px' }}>
            이미 계정이 있으신가요?{' '}
          </span>
          <button
            onClick={() => navigate('/login')}
            style={{
              color: '#2563eb',
              backgroundColor: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '14px',
              textDecoration: 'none',
              transition: 'text-decoration 0.2s'
            }}
            onMouseOver={(e) => (e.target as HTMLElement).style.textDecoration = 'underline'}
            onMouseOut={(e) => (e.target as HTMLElement).style.textDecoration = 'none'}
          >
            로그인하기
          </button>
        </div>
        </div>
      </div>

      {/* 오른쪽 패션 큐레이션 섹션 */}
      <div className="signup-image-section">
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
};

export default Signup;
