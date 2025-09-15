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

const EditUserPage = () => {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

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
  const [modelImg, setModelImg] = useState('');

  // 비밀번호 변경 상태
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // 회원탈퇴
  const [deletePassword, setDeletePassword] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);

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
        const response = await fetch(`${BASE_URL}/api/users/me`, {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ currentPassword: deletePassword }),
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


  /** ✅ 회원정보 수정 요청 */
  const updateUserInfo = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!accessToken) {
      navigate('/login');
      return;
    }

    const updateData: any = {
      nickName,
      name,
      birth,
      phone,
      address,
      gender,
      modelImg,
    };

    // 비밀번호 변경 값이 모두 입력된 경우에만 추가
    if (currentPassword && newPassword && confirmNewPassword) {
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
      setIsEditing(false);

      // 비밀번호 입력값 초기화
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');

      alert('회원정보가 수정되었습니다!');
    } catch (err: any) {
      console.error('회원정보 수정 오류:', err);
      setError(err.message || '회원정보 수정 실패. 다시 시도해주세요.');
    }
  };

  /** ✅ 사용자 정보 조회 */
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
        setModelImg(data.modelImg || '');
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
    <div className="min-h-screen flex justify-center bg-gray-100 py-10 relative">
      {/* 🔐 회원탈퇴 모달 - 최상단에 분리 */}
      {showDeleteModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white rounded-lg p-6 w-96 shadow-lg">
            <h3 className="text-lg font-semibold mb-4">회원 탈퇴 확인</h3>
            <form onSubmit={deleteUserInfo} className="space-y-4">
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="현재 비밀번호 입력"
                className="w-full border px-3 py-2 rounded"
                required
              />
              <div className="flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                >
                  탈퇴하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <div className="bg-white rounded-xl shadow-lg w-[500px] p-8">
        {/* 프로필 이미지 */}
        <div className="flex justify-center mb-6">
          <img
            src={modelImg || "/default-profile.png"}
            alt="프로필 이미지"
            className="w-32 h-32 rounded-full object-cover border"
          />
        </div>

        {/* 수정 버튼 */}
        <div className="flex justify-end mb-4">
          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className="px-4 py-2 text-sm font-medium text-white bg-green-500 rounded-md hover:bg-green-600"
          >
            {isEditing ? "수정 취소" : "내 정보 수정"}
          </button>
        </div>
        
        {/* 회원탈퇴 버튼 */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-md hover:bg-red-600"
          >
            회원 탈퇴
          </button>
        </div>



        {/* 사용자 정보 / 수정 폼 */}
        {!isEditing ? (
          <div className="space-y-4">
            <InfoRow label="아이디" value={user.loginId} />
            <InfoRow label="닉네임" value={user.nickName} />
            <InfoRow label="이름" value={user.name} />
            <InfoRow label="생년월일" value={user.birth} />
            <InfoRow label="이메일" value={user.email} />
            <InfoRow label="전화번호" value={user.phone} />
            <InfoRow label="주소" value={user.address} />
            <InfoRow
              label="성별"
              value={
                user.gender === 'MALE'
                  ? '남성'
                  : user.gender === 'FEMALE'
                  ? '여성'
                  : user.gender === 'OTHER'
                  ? '기타'
                  : '-'
              }
            />
          </div>
        ) : (
          <form className="space-y-4" onSubmit={updateUserInfo}>
            <input type="text" value={nickName} onChange={(e) => setNickname(e.target.value)} className="w-full border-b px-2 py-1" placeholder="닉네임" />
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full border-b px-2 py-1" placeholder="이름" />
            <input type="date" value={birth} onChange={(e) => setBirth(e.target.value)} className="w-full border-b px-2 py-1" />
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border-b px-2 py-1" placeholder="전화번호" />
            <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full border-b px-2 py-1" placeholder="주소" />

            <select value={gender} onChange={(e) => setGender(e.target.value as 'MALE' | 'FEMALE' | 'OTHER' | '')} className="w-full border-b px-2 py-1">
              <option value="">성별 선택</option>
              <option value="MALE">남성</option>
              <option value="FEMALE">여성</option>
              <option value="OTHER">기타</option>
            </select>

            <input type="text" value={modelImg} onChange={(e) => setModelImg(e.target.value)} className="w-full border-b px-2 py-1" placeholder="프로필 이미지 URL" />

            {/* 🔐 비밀번호 변경 영역 */}
            <hr className="my-4" />
            <h3 className="text-lg font-semibold">비밀번호 변경</h3>
            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="w-full border-b px-2 py-1" placeholder="현재 비밀번호" />
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="w-full border-b px-2 py-1" placeholder="새 비밀번호" />
            <input type="password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} className="w-full border-b px-2 py-1" placeholder="새 비밀번호 확인" />

            <button type="submit" className="w-full py-2 text-white bg-indigo-600 rounded hover:bg-indigo-700">
              저장
            </button>
          </form>
        )}

        {error && <p className="text-red-500 mt-4 text-center">{error}</p>}
      </div>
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

export default EditUserPage;
