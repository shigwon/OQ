import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import OQ_Logo from '../assets/logos/OQ_Logo_2.png';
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
    justify-content: center;
    align-items: center;
    padding: 20px;
    background-color: #050635;
  }

  .reset-password-form-card {
    width: 100%;
    max-width: 400px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    padding: 30px 25px;
    background-color: #ffffff;
    border-radius: 20px;
    box-shadow: 0 3px 15px rgba(0, 0, 0, 0.1);
    max-height: 90vh;
    overflow-y: auto;
    /* Hide scrollbar */
    scrollbar-width: none; /* Firefox */
    -ms-overflow-style: none;  /* Internet Explorer 10+ */
  }

  .reset-password-form-card::-webkit-scrollbar { /* WebKit */
    display: none;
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

  @media (max-width: 768px) {
    .reset-password-container {
      flex-direction: column;
      background-color: #050635;
    }

    .reset-password-form-section {
      width: 100%;
      order: 2;
      padding: 20px;
      min-height: calc(100vh - 300px);
    }

    .reset-password-image-section {
      width: 100%;
      height: 300px;
      order: 1;
      margin: 0;
    }

    .reset-password-form-card {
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
        {/* 비밀번호 찾기 카드 */}
        <div className="reset-password-form-card">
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
              Reset Your Password
            </p>
          </div>

          <form style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', flex: 1 }}>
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
                padding: '12px 16px',
                border: '2px solid #e5e7eb',
                borderRadius: '10px',
                fontSize: '14px',
                backgroundColor: isEmailVerified ? '#f9fafb' : '#ffffff',
                outline: 'none',
                transition: 'border-color 0.2s, box-shadow 0.2s'
              }}
              onFocus={(e) => {
                if (!isEmailVerified) {
                  (e.target as HTMLElement).style.borderColor = '#2563eb';
                  (e.target as HTMLElement).style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)';
                }
              }}
              onBlur={(e) => {
                (e.target as HTMLElement).style.borderColor = '#d1d5db';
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
                padding: '12px 16px',
                border: '2px solid #e5e7eb',
                borderRadius: '10px',
                fontSize: '14px',
                backgroundColor: isEmailVerified ? '#f9fafb' : '#ffffff',
                outline: 'none',
                transition: 'border-color 0.2s, box-shadow 0.2s'
              }}
              onFocus={(e) => {
                if (!isEmailVerified) {
                  (e.target as HTMLElement).style.borderColor = '#2563eb';
                  (e.target as HTMLElement).style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)';
                }
              }}
              onBlur={(e) => {
                (e.target as HTMLElement).style.borderColor = '#d1d5db';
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
                  padding: '12px 16px',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  fontSize: '14px',
                  backgroundColor: isEmailVerified ? '#f9fafb' : '#ffffff',
                  outline: 'none',
                  transition: 'border-color 0.2s, box-shadow 0.2s'
                }}
                onFocus={(e) => {
                  if (!isEmailVerified) {
                    (e.target as HTMLElement).style.borderColor = '#2563eb';
                    (e.target as HTMLElement).style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.1)';
                  }
                }}
                onBlur={(e) => {
                  (e.target as HTMLElement).style.borderColor = '#d1d5db';
                  (e.target as HTMLElement).style.boxShadow = 'none';
                }}
              />
              <button
                type="button"
                onClick={sendVerificationCode}
                disabled={isEmailSending || !formData.loginId || !formData.name || !formData.email || isEmailVerified}
                style={{
                  padding: '12px 16px',
                  fontSize: '12px',
                  fontWeight: '600',
                  color: 'white',
                  backgroundColor: isEmailVerified ? '#10b981' : (isEmailSending ? '#9ca3af' : '#1f2937'),
                  border: 'none',
                  borderRadius: '10px',
                  cursor: isEmailSending || isEmailVerified || !formData.email ? 'not-allowed' : 'pointer',
                  opacity: isEmailSending || isEmailVerified || !formData.email ? 0.6 : 1,
                  transition: 'background-color 0.2s',
                  minWidth: '90px'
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
                    padding: '12px 16px',
                    fontSize: '12px',
                    fontWeight: '600',
                    color: 'white',
                    backgroundColor: '#10b981',
                    border: 'none',
                    borderRadius: '10px',
                    cursor: formData.verificationCode ? 'pointer' : 'not-allowed',
                    opacity: formData.verificationCode ? 1 : 0.6,
                    transition: 'background-color 0.2s'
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

            <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
              <button
                type="button"
                onClick={() => navigate('/login')}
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
                취소
              </button>
              <button
                type="button"
                onClick={resetPassword}
                disabled={isLoading || !showPasswordFields || !formData.newPassword || !formData.confirmPassword}
                style={{
                  flex: 1,
                  padding: '12px',
                  fontSize: '14px',
                  fontWeight: '600',
                  borderRadius: '10px',
                  border: 'none',
                  color: 'white',
                  backgroundColor: isLoading || !showPasswordFields || !formData.newPassword || !formData.confirmPassword ? '#9ca3af' : '#1f2937',
                  cursor: isLoading || !showPasswordFields || !formData.newPassword || !formData.confirmPassword ? 'not-allowed' : 'pointer',
                  transition: 'background-color 0.2s, transform 0.2s'
                }}
                onMouseOver={(e) => {
                  if (!isLoading && showPasswordFields && formData.newPassword && formData.confirmPassword) {
                    (e.target as HTMLElement).style.backgroundColor = '#111827';
                  }
                }}
                onMouseOut={(e) => {
                  if (!isLoading && showPasswordFields && formData.newPassword && formData.confirmPassword) {
                    (e.target as HTMLElement).style.backgroundColor = '#1f2937';
                  }
                }}
              >
                {isLoading ? '초기화 중...' : '비밀번호 초기화'}
              </button>
            </div>
          </form>
        </div>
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