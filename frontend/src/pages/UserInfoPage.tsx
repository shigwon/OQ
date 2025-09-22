import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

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

const UserPage = () => {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const BASE_URL = import.meta.env.VITE_API_BASE_URL;
  const navigate = useNavigate();
  const accessToken = localStorage.getItem("accessToken");
  const defaultImg = (gender: string) => {
  if (gender === "FEMALE") {
      return "/assets/mannequins/female/woman_mannequin.png";
    } else if (gender === "MALE") {
      return "/assets/mannequins/male/man_mannequin.png";
    } else {
      return "/assets/default_user.png"; // fallback 이미지
    }
  };
  console.log(defaultImg);
  console.log(user);
  
  useEffect(() => {
    if (!accessToken) {
      console.log('토큰이 없습니다. 로그인 페이지로 이동합니다.');
      navigate('/login');
      return;
    }

    fetch(`${BASE_URL}/api/users/me`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`, // JWT 토큰
        },
    })
      .then((res) => {
        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            console.log('인증 실패. 로그인 페이지로 이동합니다.');
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            navigate('/login');
            return;
          }
          throw new Error("API 호출 실패");
        }
        return res.json();
      })
      .then((data) => {
        if (data) setUser(data);
      })
      .catch((err) => {
        console.error('사용자 정보 조회 실패:', err);
        if (err.message.includes('401') || err.message.includes('403')) {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          navigate('/login');
        }
      })
      .finally(() => {
        setLoading(false);
      });
  }, [accessToken, navigate]);

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#ffffff',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}>
        <div style={{
          textAlign: 'center',
          color: '#6b7280'
        }}>
          불러오는 중...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#ffffff',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}>
        <div style={{
          textAlign: 'center',
          color: '#ef4444'
        }}>
          사용자 정보를 불러올 수 없습니다.
        </div>
      </div>
    );
  }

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
            }}>내 프로필</h1>
          </div>
          <button
            onClick={() => navigate('/main')}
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

      {/* 메인 콘텐츠 */}
      <main style={{
        maxWidth: '600px',
        margin: '0 auto',
        padding: '32px 24px'
      }}>
        {/* 프로필 카드 */}
        <div style={{
          backgroundColor: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '16px',
          padding: '32px',
          marginBottom: '24px',
          textAlign: 'center'
        }}>
          {/* 프로필 이미지 */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            marginBottom: '24px'
          }}>
            <img
              src={user.modelImg}
              alt="프로필 이미지"
              style={{
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '4px solid white',
                boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)'
              }}
            />
          </div>

          <h2 style={{
            fontSize: '24px',
            fontWeight: 'bold',
            color: '#1f2937',
            marginBottom: '8px'
          }}>{user.name}</h2>

          <p style={{
            color: '#6b7280',
            fontSize: '16px',
            marginBottom: '24px'
          }}>@{user.nickName}</p>

          {/* 수정 버튼 */}
          <button
            onClick={() => navigate('/edituserinfo')}
            style={{
              backgroundColor: '#2563eb',
              color: 'white',
              padding: '12px 24px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '500',
              cursor: 'pointer'
            }}
          >
            프로필 수정
          </button>
        </div>

        {/* 정보 카드 */}
        <div style={{
          backgroundColor: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '16px',
          padding: '32px'
        }}>
          <h3 style={{
            fontSize: '18px',
            fontWeight: '600',
            color: '#1f2937',
            marginBottom: '24px'
          }}>개인정보</h3>

          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '20px'
          }}>
            <InfoRow label="아이디" value={user.loginId} />
            <InfoRow label="닉네임" value={user.nickName} />
            <InfoRow label="이름" value={user.name} />
            <InfoRow label="생년월일" value={user.birth} />
            <InfoRow label="이메일" value={user.email} />
            <InfoRow label="전화번호" value={user.phone} />
            <InfoRow label="주소" value={user.address} />
            <InfoRow label="성별" value={user.gender === 'MALE' ? '남성' : '여성'} />
          </div>
        </div>
      </main>
    </div>
  );
};

function InfoRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingBottom: '16px',
      borderBottom: '1px solid #f3f4f6'
    }}>
      <span style={{
        color: '#6b7280',
        fontWeight: '500',
        fontSize: '14px'
      }}>{label}</span>
      <span style={{
        color: '#1f2937',
        fontWeight: '400',
        fontSize: '14px'
      }}>{value}</span>
    </div>
  );
}

export default UserPage;
