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

const UserPage = () => {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const BASE_URL = import.meta.env.VITE_API_BASE_URL
  const navigate = useNavigate();
  const accessToken = localStorage.getItem("accessToken");
  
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
            if (data) {
                setUser(data);
            }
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
    return <div className="text-center mt-10">불러오는 중...</div>;
  }

  if (!user) {
    return <div className="text-center mt-10">사용자 정보를 불러올 수 없습니다.</div>;
  }

  return (
    <div className="min-h-screen bg-gray-100 py-10">
      <div className="max-w-4xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 사용자 기본 정보 */}
          <div className="bg-white rounded-xl shadow-lg p-8">
            {/* 프로필 이미지 */}
            <div className="flex justify-center mb-6">
              <img
                src={user.modelImg}
                alt="프로필 이미지"
                className="w-32 h-32 rounded-full object-cover border"
              />
            </div>

            {/* 사용자 정보 */}
            <h2 className="text-2xl font-bold text-center mb-6">내 정보</h2>
            <div className="space-y-4">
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

          {/* 스타일 선호도 */}
          <div className="lg:col-span-1">
            <UserStylePreferences userId={user.userId} />
          </div>
        </div>
      </div>
    </div>
  );
};

function InfoRow({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex justify-between border-b pb-2">
      <span className="text-gray-600 font-medium">{label}</span>
      <span className="text-gray-800">{value}</span>
    </div>
  );
}

export default UserPage;
