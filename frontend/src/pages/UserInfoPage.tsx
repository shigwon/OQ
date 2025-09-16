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
    return <div className="text-center mt-10">불러오는 중...</div>;
  }

  if (!user) {
    return <div className="text-center mt-10">사용자 정보를 불러올 수 없습니다.</div>;
  }

  return (
    <div className="min-h-screen flex justify-center bg-gray-100 py-10">
      <div className="bg-white rounded-xl shadow-lg w-[500px] p-8">
        {/* 프로필 이미지 */}
        <div className="flex justify-center mb-6">
          <img
            src={user.modelImg ? user.modelImg : defaultImg(user.gender)}
            alt="프로필 이미지"
            className="w-32 h-32 rounded-full object-cover border"
          />
        </div>

        {/* 회원정보 수정 버튼 */}
        <div className="flex justify-end mb-4">
          <button
            type="button"
            onClick={() => navigate('/edituserinfo')}
            className="px-4 py-2 text-sm font-medium text-white bg-green-500 rounded-md hover:bg-green-600"
          >
            회원정보 수정
          </button>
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
