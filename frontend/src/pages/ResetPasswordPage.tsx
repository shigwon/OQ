import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import OQ_Logo from '../assets/logos/OQ_Logo_white.png';
import LoginImage from '../assets/source/로그인이미지.png';

// CSS for consistent styling with login/signup pages
const styles = `
  .reset-password-container {
    min-height: 100vh;
    background-color: #ffffff;
    display: flex;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }

  .reset-password-form-section {
    width: 50%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 60px 80px;
    height: 100vh;
    background-color: #023534;
  }


  .reset-password-image-section {
    width: 50%;
    background-image: url(${LoginImage});
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    position: relative;
    height: 100vh;
  }

  @keyframes reset-password-fade-out {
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
    .reset-password-container {
      flex-direction: column;
      background-color: #023534;
      min-height: 100vh;
    }

    .reset-password-form-section {
      width: 100%;
      order: 1;
      padding: 80px 24px 40px;
      height: 100vh;
      min-height: 100vh;
      align-items: center;
      justify-content: center;
      position: relative;
    }

    .reset-password-image-section {
      display: none;
    }

    .reset-password-image-section.mobile-intro-active {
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
      pointer-events: none;
      animation: reset-password-fade-out 1.2s forwards;
    }
  }
`;

// Add styles to document head
if (typeof document !== 'undefined') {
  const existing = document.getElementById('reset-password-responsive-styles');
  if (!existing) {
    const styleSheet = document.createElement('style');
    styleSheet.type = 'text/css';
    styleSheet.id = 'reset-password-responsive-styles';
    styleSheet.innerText = styles;
    document.head.appendChild(styleSheet);
  }
}

const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    loginId: '',
    name: '',
    email: '',
    verificationCode: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showVerificationInput, setShowVerificationInput] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [isEmailSending, setIsEmailSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [showMobileIntro, setShowMobileIntro] = useState(false);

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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const sendVerificationCode = async () => {
    if (!formData.loginId || !formData.name || !formData.email) {
      setError('아이디, 이름, 이메일을 모두 입력해주세요.');
      return;
    }

    setIsEmailSending(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/users/email/send?email=${formData.email}&type=RESET_PASSWORD`, null);
      setShowVerificationInput(true);
      setEmailSent(true);
      setError('');
    } catch (error: any) {
      setError(error.response?.data?.message || '이메일 발송에 실패했습니다.');
      setEmailSent(false);
    } finally {
      setIsEmailSending(false);
    }
  };

  const verifyCode = async () => {
    if (!formData.verificationCode) {
      setError('인증 코드를 입력해주세요.');
      return;
    }

    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/users/email/verify`, {
        email: formData.email,
        verificationCode: formData.verificationCode
      });
      setIsEmailVerified(true);
      setShowPasswordFields(true);
      setError('');
    } catch (error: any) {
      setError(error.response?.data?.message || '인증 코드가 일치하지 않습니다.');
    }
  };

  const resetPassword = async () => {
    if (!formData.loginId || !formData.name || !formData.email) {
      setError('아이디, 이름, 이메일을 입력해주세요.');
      return;
    }

    if (!isEmailVerified) {
      setError('이메일 인증을 완료해주세요.');
      return;
    }

    if (!formData.newPassword || !formData.confirmPassword) {
      setError('새 비밀번호를 입력해주세요.');
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setError('비밀번호가 일치하지 않습니다.');
      return;
    }

    const passwordRegex = /^(?=.*[a-zA-Z])(?=.*[0-9])(?=.*[!@#$%^&*])[a-zA-Z0-9!@#$%^&*]{8,20}$/;
    if (!passwordRegex.test(formData.newPassword)) {
      setError('비밀번호는 8~20자의 영문, 숫자, 특수문자를 포함해야 합니다.');
      return;
    }

    setIsLoading(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/users/reset-password`, {
        loginId: formData.loginId,
        name: formData.name,
        email: formData.email,
        verificationCode: formData.verificationCode,
        newPassword: formData.newPassword,
        confirmPassword: formData.confirmPassword
      });

      navigate('/login');
    } catch (error: any) {
      setError(error.response?.data?.message || '비밀번호 초기화에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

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

  // 시간 포맷 함수 (분:초)
  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="reset-password-container">
      {/* 왼쪽 폼 섹션 */}
      <div className="reset-password-form-section">
        {/* 뒤로가기 버튼 */}
        <button
          onClick={() => navigate(-1)}
          style={{
            position: 'absolute',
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
          }}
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
        <div
          style={{
            textAlign: 'center',
            marginBottom: isMobile ? '36px' : '50px'
          }}
        >
          <div
            style={{
              width: isMobile ? '200px' : '280px',
              height: isMobile ? '80px' : '100px',
              margin: '0 auto 30px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '28px',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 12px 36px rgba(0, 0, 0, 0.2)',
              backgroundColor: 'rgba(11, 11, 11, 0.1)'
            }}
          >
            <img
              src={OQ_Logo}
              alt="OQ Logo"
              style={{ width: isMobile ? '200px' : '300px', height: 'auto' }}
            />
          </div>

          <p style={{
            color: 'rgba(255, 255, 255, 0.7)',
            fontSize: isMobile ? '13px' : '16px',
            margin: 0,
            fontWeight: '400',
            letterSpacing: '0.3px'
          }}>
            Reset Your Password
          </p>
        </div>

        <form
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: isMobile ? '14px' : '20px',
            width: '100%',
            maxWidth: isMobile ? '320px' : '360px'
          }}
        >
            {/* 아이디 입력 */}
            <input
              type="text"
              name="loginId"
              value={formData.loginId}
              onChange={handleInputChange}
              disabled={isEmailVerified}
              placeholder="아이디"
              style={{
                width: '100%',
                padding: '14px 18px',
                border: '2px solid #e5e7eb',
                borderRadius: '5px',
                fontSize: '15px',
                backgroundColor: isEmailVerified ? '#f9fafb' : '#ffffff',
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

            {/* 이름 입력 */}
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              disabled={isEmailVerified}
              placeholder="이름"
              style={{
                width: '100%',
                padding: '14px 18px',
                border: '2px solid #e5e7eb',
                borderRadius: '5px',
                fontSize: '15px',
                backgroundColor: isEmailVerified ? '#f9fafb' : '#ffffff',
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

            {/* 이메일 + 인증 버튼 */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                disabled={isEmailVerified}
                placeholder="이메일"
                style={{
                  flex: 1,
                  padding: '14px 18px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '5px',
                  fontSize: '15px',
                  backgroundColor: isEmailVerified ? '#f9fafb' : '#ffffff',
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
                onClick={sendVerificationCode}
                disabled={isEmailSending || !formData.loginId || !formData.name || !formData.email || isEmailVerified}
                style={{
                  padding: '14px 18px',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: 'white',
                  backgroundColor: isEmailVerified ? '#10b981' : (isEmailSending ? '#9ca3af' : 'rgba(16, 185, 129, 0.5)'),
                  border: 'none',
                  borderRadius: '8px',
                  cursor: isEmailSending || isEmailVerified || !formData.email ? 'not-allowed' : 'pointer',
                  opacity: isEmailSending || isEmailVerified || !formData.email ? 0.6 : 1,
                  transition: 'background-color 0.2s',
                  backdropFilter: 'blur(10px)',
                  minWidth: '90px'
                }}
                onMouseOver={(e) => {
                  if (!isEmailVerified && !isEmailSending && formData.email) {
                    (e.target as HTMLElement).style.backgroundColor = 'rgba(5, 150, 105, 0.5)';
                  }
                }}
                onMouseOut={(e) => {
                  if (!isEmailVerified && !isEmailSending && formData.email) {
                    (e.target as HTMLElement).style.backgroundColor = 'rgba(16, 185, 129, 0.5)';
                  }
                }}
              >
                {isEmailVerified ? '인증 완료' : (isEmailSending ? '발송 중...' : (emailSent ? '재전송' : '이메일 인증'))}
              </button>
            </div>

            {showVerificationInput && !isEmailVerified && (
              <>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input
                  type="text"
                  name="verificationCode"
                  value={formData.verificationCode}
                  onChange={handleInputChange}
                  placeholder="인증 코드 입력"
                  maxLength={6}
                  style={{
                    flex: 1,
                    padding: '14px 18px',
                    border: '2px solid #e5e7eb',
                    borderRadius: '5px',
                    fontSize: '15px',
                    backgroundColor: '#ffffff',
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
                  onClick={verifyCode}
                  disabled={!formData.verificationCode}
                  style={{
                    padding: '14px 18px',
                    fontSize: '13px',
                    fontWeight: '600',
                    color: 'white',
                    backgroundColor: 'rgba(16, 185, 129, 0.5)',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: formData.verificationCode ? 'pointer' : 'not-allowed',
                    opacity: formData.verificationCode ? 1 : 0.6,
                    transition: 'background-color 0.2s',
                    backdropFilter: 'blur(10px)'
                  }}
                  onMouseOver={(e) => {
                    if (formData.verificationCode) {
                      (e.target as HTMLElement).style.backgroundColor = 'rgba(5, 150, 105, 0.5)';
                    }
                  }}
                  onMouseOut={(e) => {
                    if (formData.verificationCode) {
                      (e.target as HTMLElement).style.backgroundColor = 'rgba(16, 185, 129, 0.5)';
                    }
                  }}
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

            {showPasswordFields && (
              <>
                {/* 새 비밀번호 */}
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="newPassword"
                    value={formData.newPassword}
                    onChange={handleInputChange}
                    placeholder="새 비밀번호"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      paddingRight: '40px',
                      border: '2px solid #e5e7eb',
                      borderRadius: '10px',
                      fontSize: '14px',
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
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#6b7280'
                    }}
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>

                {/* 비밀번호 확인 */}
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  placeholder="비밀번호 확인"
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
                    (e.target as HTMLElement).style.borderColor = '#2563eb';
                    (e.target as HTMLElement).style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)';
                  }}
                  onBlur={(e) => {
                    (e.target as HTMLElement).style.borderColor = '#d1d5db';
                    (e.target as HTMLElement).style.boxShadow = 'none';
                  }}
                />
              </>
            )}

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
              type="button"
              onClick={resetPassword}
              disabled={isLoading || !showPasswordFields || !formData.newPassword || !formData.confirmPassword}
              style={{
                width: '100%',
                padding: '16px',
                backgroundColor: isLoading || !showPasswordFields || !formData.newPassword || !formData.confirmPassword ? '#9ca3af' : 'rgba(16, 185, 129, 0.5)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: isLoading || !showPasswordFields || !formData.newPassword || !formData.confirmPassword ? 'not-allowed' : 'pointer',
                transition: 'background-color 0.2s, transform 0.2s, box-shadow 0.2s',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)',
                backdropFilter: 'blur(10px)'
              }}
              onMouseOver={(e) => {
                if (!isLoading && showPasswordFields && formData.newPassword && formData.confirmPassword) {
                  (e.target as HTMLElement).style.backgroundColor = 'rgba(5, 150, 105, 0.5)';
                  (e.target as HTMLElement).style.transform = 'translateY(-2px)';
                  (e.target as HTMLElement).style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.4)';
                }
              }}
              onMouseOut={(e) => {
                if (!isLoading && showPasswordFields && formData.newPassword && formData.confirmPassword) {
                  (e.target as HTMLElement).style.backgroundColor = 'rgba(16, 185, 129, 0.5)';
                  (e.target as HTMLElement).style.transform = 'translateY(0)';
                  (e.target as HTMLElement).style.boxShadow = '0 4px 14px rgba(16, 185, 129, 0.3)';
                }
              }}
            >
              {isLoading ? '초기화 중...' : '비밀번호 초기화'}
            </button>
        </form>
      </div>

      {/* 오른쪽 이미지 섹션 */}
      <div className="reset-password-image-section">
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

export default ResetPasswordPage;