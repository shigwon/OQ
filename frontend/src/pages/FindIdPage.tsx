import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import OQ_Logo from '../assets/logos/OQ_Logo_white.png';
import LoginImage from '../assets/source/로그인이미지.png';

// CSS for consistent styling with login/signup pages
const styles = `
  .find-id-container {
    min-height: 100vh;
    background-color: #ffffff;
    display: flex;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }

  .find-id-form-section {
    width: 50%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 60px 80px;
    height: 100vh;
    background-color: #023534;
  }


  .find-id-image-section {
    width: 50%;
    background-image: url(${LoginImage});
    background-size: cover;
    background-position: center;
    background-repeat: no-repeat;
    position: relative;
    height: 100vh;
  }

  @keyframes find-id-fade-out {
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
    .find-id-container {
      flex-direction: column;
      background-color: #023534;
      min-height: 100vh;
    }

    .find-id-form-section {
      width: 100%;
      order: 1;
      padding: 80px 24px 40px;
      height: 100vh;
      min-height: 100vh;
      align-items: center;
      justify-content: center;
    }

    .find-id-image-section {
      display: none;
    }

    .find-id-image-section.mobile-intro-active {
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
      animation: find-id-fade-out 1.2s forwards;
    }
  }
`;

// Add styles to document head
if (typeof document !== 'undefined') {
  const existing = document.getElementById('find-id-responsive-styles');
  if (!existing) {
    const styleSheet = document.createElement('style');
    styleSheet.type = 'text/css';
    styleSheet.id = 'find-id-responsive-styles';
    styleSheet.innerText = styles;
    document.head.appendChild(styleSheet);
  }
}

const FindIdPage: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    verificationCode: ''
  });
  const [foundId, setFoundId] = useState('');
  const [createdAt, setCreatedAt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showVerificationInput, setShowVerificationInput] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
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
    if (!formData.name || !formData.email) {
      setError('이름과 이메일을 모두 입력해주세요.');
      return;
    }

    setIsEmailSending(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/users/email/send?email=${formData.email}&type=FIND_ID`, null);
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
      setError('');
    } catch (error: any) {
      setError(error.response?.data?.message || '인증 코드가 일치하지 않습니다.');
    }
  };

  const findId = async () => {
    if (!formData.name || !formData.email) {
      setError('이름과 이메일을 입력해주세요.');
      return;
    }

    if (!isEmailVerified) {
      setError('이메일 인증을 완료해주세요.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/users/find-id`, {
        name: formData.name,
        email: formData.email,
        verificationCode: formData.verificationCode
      });

      setFoundId(response.data.loginId);
      setCreatedAt(response.data.createdAt);
    } catch (error: any) {
      setError(error.response?.data?.message || '아이디 찾기에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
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

  if (foundId) {
    return (
      <div className="find-id-container">
        {/* 왼쪽 폼 섹션 */}
        <div className="find-id-form-section">
          {/* 아이디 찾기 완료 카드 */}
          <div className="find-id-form-card">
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
                color: '#6b7280',
                fontSize: '14px',
                margin: 0,
                fontWeight: '500',
                wordBreak: 'keep-all',
                whiteSpace: 'nowrap'
              }}>
                ID Found Successfully!
              </p>
            </div>

            {/* 결과 표시 */}
            <div style={{
              width: '100%',
              textAlign: 'center',
              marginBottom: '24px'
            }}>
              <div style={{
                backgroundColor: '#f9fafb',
                borderRadius: '12px',
                padding: '24px',
                border: '1px solid #e5e7eb'
              }}>
                <p style={{
                  fontSize: '14px',
                  color: '#6b7280',
                  margin: '0 0 8px 0'
                }}>
                  회원님의 아이디는
                </p>
                <p style={{
                  fontSize: '24px',
                  fontWeight: '700',
                  color: '#2563eb',
                  margin: '0 0 16px 0'
                }}>
                  {foundId}
                </p>
                <p style={{
                  fontSize: '12px',
                  color: '#9ca3af',
                  margin: 0
                }}>
                  가입일: {formatDate(createdAt)}
                </p>
              </div>
            </div>

            {/* 버튼들 */}
            <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
              <button
                onClick={() => navigate('/login')}
                style={{
                  flex: 1,
                  padding: '12px',
                  fontSize: '14px',
                  fontWeight: '600',
                  borderRadius: '10px',
                  border: 'none',
                  color: 'white',
                  backgroundColor: '#1f2937',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s, transform 0.2s'
                }}
                onMouseOver={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = '#111827';
                }}
                onMouseOut={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = '#1f2937';
                }}
              >
                로그인하기
              </button>
              <button
                onClick={() => navigate('/reset-password')}
                style={{
                  flex: 1,
                  padding: '12px',
                  fontSize: '14px',
                  fontWeight: '600',
                  borderRadius: '10px',
                  border: '2px solid #e5e7eb',
                  color: '#6b7280',
                  backgroundColor: '#ffffff',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s, transform 0.2s'
                }}
                onMouseOver={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = '#f9fafb';
                }}
                onMouseOut={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = '#ffffff';
                }}
              >
                비밀번호 찾기
              </button>
            </div>
          </div>
        </div>

        {/* 오른쪽 이미지 섹션 */}
        <div className="find-id-image-section">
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

  return (
    <div className="find-id-container">
      {/* 왼쪽 폼 섹션 */}
      <div className="find-id-form-section">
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
              backgroundColor: 'rgba(21, 20, 20, 0.1)'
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
            Find Your ID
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
            {/* 이름 입력 */}
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="이름"
              style={{
                width: '100%',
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
                disabled={isEmailSending || !formData.name || !formData.email || isEmailVerified}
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
              onClick={findId}
              disabled={isLoading || !isEmailVerified}
              style={{
                width: '100%',
                padding: '16px',
                backgroundColor: isLoading || !isEmailVerified ? '#9ca3af' : 'rgba(16, 185, 129, 0.5)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: '600',
                cursor: isLoading || !isEmailVerified ? 'not-allowed' : 'pointer',
                transition: 'background-color 0.2s, transform 0.2s, box-shadow 0.2s',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)',
                backdropFilter: 'blur(10px)'
              }}
              onMouseOver={(e) => {
                if (!isLoading && isEmailVerified) {
                  (e.target as HTMLElement).style.backgroundColor = 'rgba(5, 150, 105, 0.5)';
                  (e.target as HTMLElement).style.transform = 'translateY(-2px)';
                  (e.target as HTMLElement).style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.4)';
                }
              }}
              onMouseOut={(e) => {
                if (!isLoading && isEmailVerified) {
                  (e.target as HTMLElement).style.backgroundColor = 'rgba(16, 185, 129, 0.5)';
                  (e.target as HTMLElement).style.transform = 'translateY(0)';
                  (e.target as HTMLElement).style.boxShadow = '0 4px 14px rgba(16, 185, 129, 0.3)';
                }
              }}
            >
              {isLoading ? '찾는 중...' : '아이디 찾기'}
            </button>
        </form>
      </div>

      {/* 오른쪽 이미지 섹션 */}
      <div className="find-id-image-section">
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

export default FindIdPage;