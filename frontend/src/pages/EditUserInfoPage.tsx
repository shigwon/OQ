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

  // 시/도에 따른 구/군 목록
  const districtsByCity: { [key: string]: string[] } = {
    '서울특별시': ['강남구', '강동구', '강북구', '강서구', '관악구', '광진구', '구로구', '금천구', '노원구', '도봉구', '동대문구', '동작구', '마포구', '서대문구', '서초구', '성동구', '성북구', '송파구', '양천구', '영등포구', '용산구', '은평구', '종로구', '중구', '중랑구'],
    '부산광역시': ['강서구', '금정구', '기장군', '남구', '동구', '동래구', '부산진구', '북구', '사상구', '사하구', '서구', '수영구', '연제구', '영도구', '중구', '해운대구'],
    '대구광역시': ['남구', '달서구', '달성군', '동구', '북구', '서구', '수성구', '중구'],
    '인천광역시': ['강화군', '계양구', '남동구', '동구', '미추홀구', '부평구', '서구', '연수구', '옹진군', '중구'],
    '광주광역시': ['광산구', '남구', '동구', '북구', '서구'],
    '대전광역시': ['대덕구', '동구', '서구', '유성구', '중구'],
    '울산광역시': ['남구', '동구', '북구', '울주군', '중구'],
    '세종특별자치시': ['세종시'],
    '경기도': ['가평군', '고양시', '과천시', '광명시', '광주시', '구리시', '군포시', '김포시', '남양주시', '동두천시', '부천시', '성남시', '수원시', '시흥시', '안산시', '안성시', '안양시', '양주시', '양평군', '여주시', '연천군', '오산시', '용인시', '의왕시', '의정부시', '이천시', '파주시', '평택시', '포천시', '하남시', '화성시'],
    '강원특별자치도': ['강릉시', '고성군', '동해시', '삼척시', '속초시', '양구군', '양양군', '영월군', '원주시', '인제군', '정선군', '철원군', '춘천시', '태백시', '평창군', '홍천군', '화천군', '횡성군'],
    '충청북도': ['괴산군', '단양군', '보은군', '영동군', '옥천군', '음성군', '제천시', '증평군', '진천군', '청주시', '충주시'],
    '충청남도': ['계룡시', '공주시', '금산군', '논산시', '당진시', '보령시', '부여군', '서산시', '서천군', '아산시', '예산군', '천안시', '청양군', '태안군', '홍성군'],
    '전라북도': ['고창군', '군산시', '김제시', '남원시', '무주군', '부안군', '순창군', '완주군', '익산시', '임실군', '장수군', '전주시', '정읍시', '진안군'],
    '전라남도': ['강진군', '고흥군', '곡성군', '광양시', '구례군', '나주시', '담양군', '목포시', '무안군', '보성군', '순천시', '신안군', '여수시', '영광군', '영암군', '완도군', '장성군', '장흥군', '진도군', '함평군', '해남군', '화순군'],
    '경상북도': ['경산시', '경주시', '고령군', '구미시', '군위군', '김천시', '문경시', '봉화군', '상주시', '성주군', '안동시', '영덕군', '영양군', '영주시', '영천시', '예천군', '울릉군', '울진군', '의성군', '청도군', '청송군', '칠곡군', '포항시'],
    '경상남도': ['거제시', '거창군', '고성군', '김해시', '남해군', '밀양시', '사천시', '산청군', '양산시', '의령군', '진주시', '창녕군', '창원시', '통영시', '하동군', '함안군', '함양군', '합천군'],
    '제주특별자치도': ['서귀포시', '제주시']
  };

  // 개인정보 수정 상태
  const [nickName, setNickname] = useState('');
  const [name, setName] = useState('');
  const [birth, setBirth] = useState('');
  const [phone, setPhone] = useState('');
  const [addressSi, setAddressSi] = useState('');
  const [addressGu, setAddressGu] = useState('');
  const [addressDetail, setAddressDetail] = useState('');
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

    // 주소 조합
    const fullAddress = addressSi && addressGu && addressDetail
      ? `${addressSi} ${addressGu} ${addressDetail}`
      : addressSi && addressGu
      ? `${addressSi} ${addressGu}`
      : addressSi || '';

    const updateData: any = {
      nickName,
      name,
      birth,
      phone,
      address: fullAddress,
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

        // 주소를 공백으로 분리
        if (data.address) {
          const addressParts = data.address.split(' ');
          setAddressSi(addressParts[0] || '');
          setAddressGu(addressParts[1] || '');
          setAddressDetail(addressParts.slice(2).join(' ') || '');
        } else {
          setAddressSi('');
          setAddressGu('');
          setAddressDetail('');
        }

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

                <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                  <select
                    value={addressSi}
                    onChange={(e) => {
                      setAddressSi(e.target.value);
                      setAddressGu(''); // 시/도 변경 시 구/군 초기화
                    }}
                    style={{
                      flex: '1',
                      padding: '12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none',
                      backgroundColor: 'white'
                    }}
                  >
                    <option value="">시/도 선택</option>
                    <option value="서울특별시">서울특별시</option>
                    <option value="부산광역시">부산광역시</option>
                    <option value="대구광역시">대구광역시</option>
                    <option value="인천광역시">인천광역시</option>
                    <option value="광주광역시">광주광역시</option>
                    <option value="대전광역시">대전광역시</option>
                    <option value="울산광역시">울산광역시</option>
                    <option value="세종특별자치시">세종특별자치시</option>
                    <option value="경기도">경기도</option>
                    <option value="강원특별자치도">강원특별자치도</option>
                    <option value="충청북도">충청북도</option>
                    <option value="충청남도">충청남도</option>
                    <option value="전라북도">전라북도</option>
                    <option value="전라남도">전라남도</option>
                    <option value="경상북도">경상북도</option>
                    <option value="경상남도">경상남도</option>
                    <option value="제주특별자치도">제주특별자치도</option>
                  </select>

                  <select
                    value={addressGu}
                    onChange={(e) => setAddressGu(e.target.value)}
                    disabled={!addressSi}
                    style={{
                      flex: '1',
                      padding: '12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      fontSize: '14px',
                      outline: 'none',
                      backgroundColor: addressSi ? 'white' : '#f9fafb',
                      cursor: addressSi ? 'pointer' : 'not-allowed'
                    }}
                  >
                    <option value="">구/군 선택</option>
                    {addressSi && districtsByCity[addressSi]?.map((district) => (
                      <option key={district} value={district}>
                        {district}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="text"
                  value={addressDetail}
                  onChange={(e) => setAddressDetail(e.target.value)}
                  placeholder="상세 주소 입력"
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
