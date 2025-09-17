import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import UserStylePreferences from '../components/UserStylePreferences';

interface UserInfo {
  userId: number;
  loginId: string;
  nickName: string;
  name: string;
  birth: string;
  email: string;
  phone: string;
  address: string;
  gender: string;
  modelImg: string;
}

const EditUserInfoPage = () => {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const navigate = useNavigate();
  const accessToken = localStorage.getItem("accessToken");

  // 개인정보 수정 상태
  const [nickName, setNickname] = useState('');
  const [name, setName] = useState('');
  const [birth, setBirth] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [gender, setGender] = useState<'MALE' | 'FEMALE' | 'OTHER' | ''>('');


  // 비밀번호 변경 상태
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // 회원탈퇴
  const [deletePassword, setDeletePassword] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  /** 비밀번호 유효성 검사 */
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

  /** 폼 데이터 유효성 검사 */
  const validateFormData = (): string => {
    if (nickName && nickName.length < 2) {
      return '닉네임은 2자 이상이어야 합니다.';
    }
    if (name && name.length < 1) {
      return '이름은 1자 이상이어야 합니다.';
    }
    if (birth) {
      const birthDate = new Date(birth);
      const today = new Date();
      if (birthDate >= today) {
        return '생년월일은 과거 날짜여야 합니다.';
      }
    }
    if (phone && !/^01[0-9]-\d{3,4}-\d{4}$/.test(phone)) {
      return '전화번호는 010-1234-5678 형식이어야 합니다.';
    }
    return '';
  };

  /** 비밀번호 요구사항 체크 (백엔드 규칙에 맞춤) */
  const getPasswordRequirements = (pwd: string) => {
    return {
      length: pwd.length >= 8,
      lowercase: /(?=.*[a-z])/.test(pwd),
      number: /(?=.*\d)/.test(pwd),
      specialChar: /(?=.*[@$!%*?&])/.test(pwd)
    };
  };

  const deleteUserInfo = async (e: React.FormEvent) => {
      e.preventDefault();

      if (!accessToken) {
        navigate("/login");
        return;
      }

      if (!deletePassword) {
        alert("비밀번호를 입력해주세요.");
        return;
      }

      try {
        const response = await fetch(`${BASE_URL}/api/users/me?password=${encodeURIComponent(deletePassword)}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || "회원 탈퇴 실패");
        }

        alert("회원 탈퇴가 완료되었습니다.");
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        navigate("/login");
      } catch (err: any) {
        console.error("회원 탈퇴 오류:", err);
        setError(err.message || "회원 탈퇴 실패. 다시 시도해주세요.");
      } finally {
        setShowDeleteModal(false);
        setDeletePassword("");
      }
    };


  /** 회원정보 수정 요청 */
  const updateUserInfo = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!accessToken) {
      navigate('/login');
      return;
    }

    // 폼 데이터 유효성 검사
    const formError = validateFormData();
    if (formError) {
      setError(formError);
      return;
    }

    const updateData: any = {
      nickName,
      name,
      birth,
      phone,
      address,
      gender,
    };

    // 비밀번호 변경 값이 모두 입력된 경우에만 추가
    if (currentPassword && newPassword && confirmNewPassword) {
      // 새 비밀번호 유효성 검사
      const pwdError = validatePassword(newPassword);
      if (pwdError) {
        setPasswordError(pwdError);
        return;
      }

      // 비밀번호 확인 일치 검사
      if (newPassword !== confirmNewPassword) {
        setPasswordError('새 비밀번호와 비밀번호 확인이 일치하지 않습니다.');
        return;
      }

      setPasswordError(''); // 에러 초기화
      updateData.currentPassword = currentPassword;
      updateData.newPassword = newPassword;
      updateData.confirmNewPassword = confirmNewPassword;
    }

    try {
      const response = await fetch(`${BASE_URL}/api/users/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || '회원정보 수정 실패');
      }

      const updatedUser = await response.json();
      setUser(updatedUser); // 화면 갱신

      // 비밀번호 입력값 초기화
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');

      alert('회원정보가 수정되었습니다!');
      navigate('/me')
    } catch (err: any) {
      console.error('회원정보 수정 오류:', err);
      setError(err.message || '회원정보 수정 실패. 다시 시도해주세요.');
    }
  };

  /** 사용자 정보 조회 */
  useEffect(() => {
    if (!accessToken) {
      navigate('/login');
      return;
    }

    fetch(`${BASE_URL}/api/users/me`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error("API 호출 실패");
        return res.json();
      })
      .then((data) => {
        setUser(data);
        // 수정 상태 초기화
        setNickname(data.nickName || '');
        setName(data.name || '');
        setBirth(data.birth || '');
        setPhone(data.phone || '');
        setAddress(data.address || '');
        setGender(data.gender || '');
      })
      .catch((err) => {
        console.error('사용자 정보 조회 실패:', err);
        setError("사용자 정보를 불러오지 못했습니다.");
      })
      .finally(() => setLoading(false));
  }, [accessToken, navigate]);

  if (loading) return <div className="text-center mt-10">불러오는 중...</div>;
  if (!user) return <div className="text-center mt-10">사용자 정보를 불러올 수 없습니다.</div>;

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#ffffff',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    }}>
      {/* 헤더 */}
      <header style={{
        backgroundColor: '#ffffff',
        borderBottom: '1px solid #e5e7eb',
        padding: '16px 24px',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{
          maxWidth: '1200px',
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h1 style={{
              fontSize: '20px',
              fontWeight: 'bold',
              color: '#111827',
              margin: 0
            }}>회원정보 수정</h1>
          </div>
          <button
            onClick={() => navigate(-1)}
            style={{
              padding: '10px 20px',
              backgroundColor: '#1f2937',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            뒤로가기
          </button>
        </div>
      </header>

      {/* 회원탈퇴 모달 */}
      {showDeleteModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          zIndex: 50,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            padding: '24px',
            width: '400px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
          }}>
            <h3 style={{
              fontSize: '18px',
              fontWeight: '600',
              marginBottom: '16px',
              color: '#1f2937'
            }}>회원 탈퇴 확인</h3>
            <form onSubmit={deleteUserInfo}>
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="현재 비밀번호 입력"
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  fontSize: '14px',
                  marginBottom: '20px',
                  outline: 'none'
                }}
                required
              />
              <div style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '12px'
              }}>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#f3f4f6',
                    color: '#374151',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '14px',
                    cursor: 'pointer'
                  }}
                >
                  취소
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#ef4444',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '14px',
                    fontWeight: '500',
                    cursor: 'pointer'
                  }}
                >
                  탈퇴하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 메인 콘텐츠 */}
      <main style={{
        maxWidth: '600px',
        margin: '0 auto',
        padding: '32px 24px'
      }}>
        <div style={{
          backgroundColor: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '16px',
          padding: '32px'
        }}>
          {/* 회원탈퇴 버튼 */}
          <div style={{
            display: 'flex',
            justifyContent: 'flex-end',
            marginBottom: '24px'
          }}>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              style={{
                padding: '8px 16px',
                backgroundColor: '#ef4444',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '500',
                cursor: 'pointer'
              }}
            >
              회원 탈퇴
            </button>
          </div>

          {/* 사용자 정보 수정 폼 */}
          <form onSubmit={updateUserInfo}>
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '24px'
            }}>
              <div>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '6px'
                }}>닉네임</label>
                <input
                  type="text"
                  value={nickName}
                  onChange={(e) => setNickname(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                  placeholder="닉네임을 입력하세요"
                />
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '6px'
                }}>이름</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                  placeholder="이름을 입력하세요"
                />
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '6px'
                }}>생년월일</label>
                <input
                  type="date"
                  value={birth}
                  onChange={(e) => setBirth(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                />
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '6px'
                }}>전화번호</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                  placeholder="전화번호를 입력하세요"
                />
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '6px'
                }}>주소</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                  placeholder="주소를 입력하세요"
                />
              </div>

              <div>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: '500',
                  color: '#374151',
                  marginBottom: '6px'
                }}>성별</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'MALE' | 'FEMALE' | 'OTHER' | '')}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '8px',
                    fontSize: '14px',
                    outline: 'none',
                    backgroundColor: 'white'
                  }}
                >
                  <option value="">성별 선택</option>
                  <option value="MALE">남성</option>
                  <option value="FEMALE">여성</option>
                  <option value="OTHER">기타</option>
                </select>
              </div>

              {/* 비밀번호 변경 영역 */}
              <div style={{
                borderTop: '1px solid #e5e7eb',
                paddingTop: '24px',
                marginTop: '24px'
              }}>
                <h3 style={{
                  fontSize: '16px',
                  fontWeight: '600',
                  color: '#1f2937',
                  marginBottom: '16px'
                }}>비밀번호 변경</h3>

                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px'
                }}>
                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '14px',
                      fontWeight: '500',
                      color: '#374151',
                      marginBottom: '6px'
                    }}>현재 비밀번호</label>
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '12px',
                        border: '1px solid #d1d5db',
                        borderRadius: '8px',
                        fontSize: '14px',
                        outline: 'none'
                      }}
                      placeholder="현재 비밀번호를 입력하세요"
                    />
                  </div>

                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '14px',
                      fontWeight: '500',
                      color: '#374151',
                      marginBottom: '6px'
                    }}>새 비밀번호</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => {
                        const value = e.target.value;
                        setNewPassword(value);
                        if (passwordError) setPasswordError(''); // 입력 시 에러 초기화

                        // 실시간 비밀번호 검증
                        if (value) {
                          const error = validatePassword(value);
                          setPasswordError(error);
                        }
                      }}
                      style={{
                        width: '100%',
                        padding: '12px',
                        border: '1px solid #d1d5db',
                        borderRadius: '8px',
                        fontSize: '14px',
                        outline: 'none'
                      }}
                      placeholder="새 비밀번호를 입력하세요"
                    />
                    {/* 비밀번호 요구사항 인디케이터 */}
                    {newPassword && (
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
                          const requirements = getPasswordRequirements(newPassword);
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
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </div>

                  <div>
                    <label style={{
                      display: 'block',
                      fontSize: '14px',
                      fontWeight: '500',
                      color: '#374151',
                      marginBottom: '6px'
                    }}>새 비밀번호 확인</label>
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '12px',
                        border: '1px solid #d1d5db',
                        borderRadius: '8px',
                        fontSize: '14px',
                        outline: 'none'
                      }}
                      placeholder="새 비밀번호를 다시 입력하세요"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                style={{
                  width: '100%',
                  padding: '16px',
                  backgroundColor: '#2563eb',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '16px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  marginTop: '24px'
                }}
              >
                회원정보 수정
              </button>
            </div>
          </form>

          {error && (
            <p style={{
              color: '#ef4444',
              marginTop: '16px',
              textAlign: 'center',
              fontSize: '14px'
            }}>{error}</p>
          )}
        </div>
      </main>
    </div>
  );
};

function InfoRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between border-b pb-2">
      <span className="text-gray-600 font-medium">{label}</span>
      <span className="text-gray-800">{value || '-'}</span>
    </div>
  );
}

export default EditUserInfoPage;
