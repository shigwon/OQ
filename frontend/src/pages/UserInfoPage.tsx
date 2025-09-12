import { useEffect, useState } from 'react';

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
  const BASE_URL = 'http://j13c202.p.ssafy.io/'
  const accessToken = localStorage.getItem("accessToken");
  useEffect(() => {
    if (!accessToken) return; // 토큰 없으면 요청하지 않음

    fetch(`${BASE_URL}/api/users/me`, {
        method: "GET",
        headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`, // JWT 토큰
        },
    })
        .then((res) => {
        if (!res.ok) {
            throw new Error("API 호출 실패");
        }
        return res.json();
        })
        .then((data) => setUser(data))
        .catch((err) => console.error(err));
  }, [accessToken]);

  if (!user) {
    return <div className="text-center mt-10">불러오는 중...</div>;
  }

  return (
    <div className="min-h-screen flex justify-center bg-gray-100 py-10">
      <div className="bg-white rounded-xl shadow-lg w-[500px] p-8">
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
