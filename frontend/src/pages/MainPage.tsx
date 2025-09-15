import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import StyleCategorySelector from '../components/StyleCategorySelector';
import useAuthStore from '../stores/authStore';

interface StylePreferenceStatus {
  hasStylePreferences: boolean;
}

const MainPage = () => {
    const PageName = '나는야 메인 페이지'
    const navigate = useNavigate();
    const { user, isLoggedIn, initializeFromToken } = useAuthStore();
    const [hasStylePreferences, setHasStylePreferences] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(true);

    const BASE_URL = import.meta.env.VITE_API_BASE_URL;
    const accessToken = localStorage.getItem("accessToken");

    useEffect(() => {
        const initializeAuth = async () => {
            if (accessToken && !user) {
                await initializeFromToken();
            }
            checkStylePreferenceStatus();
        };

        initializeAuth();
    }, [accessToken, user, initializeFromToken]);

    const checkStylePreferenceStatus = async () => {
        if (!accessToken) {
            setHasStylePreferences(false);
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(`${BASE_URL}/api/styles/preferences/me/status`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${accessToken}`,
                },
            });

            if (!response.ok) {
                throw new Error('스타일 선호도 상태 확인 실패');
            }

            const hasPreferences: boolean = await response.json();
            setHasStylePreferences(hasPreferences);
        } catch (error) {
            console.error('스타일 선호도 상태 확인 중 오류:', error);
            setHasStylePreferences(false);
        } finally {
            setLoading(false);
        }
    };

    const handleUserInfo = async () => {
        navigate('/me')
    }

    const handleAdminPage = () => {
        navigate('/admin')
    }

    const handleStyleSelectionComplete = (selectedCategories: number[]) => {
        console.log('스타일 선택 완료:', selectedCategories);
        setHasStylePreferences(true);
        // 스타일 선택 완료 후 안내 메시지
        alert('스타일 선호도가 저장되었습니다! 언제든지 내 정보 페이지에서 변경할 수 있습니다.');
    };

    const handleSkipStyleSelection = () => {
        setHasStylePreferences(true);
    };

    const handleLogOut = async () => {
    try {
        // 1. 토큰 삭제
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");

        // // 2. (선택) 서버 로그아웃 API 호출
        // await fetch(`${BASE_URL}/api/users/logout`, {
        // method: "POST",
        // headers: {
        //     "Content-Type": "application/json",
        //     Authorization: `Bearer ${accessToken}`, // 있으면 전달
        // },
        // }).catch(() => {
        // // 서버 로그아웃이 없어도 무시
        // console.log("서버 로그아웃 요청 실패 (무시)");
        // });

        // 3. 페이지 이동
        navigate("/login");
    } catch (err) {
        console.error("로그아웃 실패:", err);
    }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                    <p className="text-gray-600">로딩 중...</p>
                </div>
            </div>
        );
    }

    if (accessToken && hasStylePreferences === false) {
        return (
            <StyleCategorySelector 
                onComplete={handleStyleSelectionComplete}
                onSkip={handleSkipStyleSelection}
            />
        );
    }

    return (
        <div>여기가 메인인가요? {PageName}
          <div className="flex items-center space-x-2">
            <button type="button" onClick={handleUserInfo} className="px-4 py-2 text-sm font-medium text-white bg-green-500 rounded-md hover:bg-green-600">내 회원 정보</button>

            {user && user.role === 'admin' && (
              <button type="button" onClick={handleAdminPage} className="px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-md hover:bg-red-600">관리자 페이지</button>
            )}
          </div>
          <div className="flex items-center space-x-2">
            <button type="button" onClick={handleLogOut} className="px-4 py-2 text-sm font-medium text-white bg-red-700 rounded-md hover:bg-red-700">로그아웃</button>
          </div>
        </div>
    )
}

export default MainPage;