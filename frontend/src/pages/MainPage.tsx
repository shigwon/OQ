import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import StyleCategorySelector from '../components/StyleCategorySelector';
import useAuthStore from '../stores/authStore';

interface StylePreferenceStatus {
  hasStylePreferences: boolean;
}

interface ClothingItem {
  id: number;
  name: string;
  imageUrl: string;
  category: 'top' | 'bottom';
  brand?: string;
  price?: number;
}

interface RecommendedSet {
  id: number;
  setName: string;
  top: ClothingItem;
  bottom: ClothingItem;
  style: string;
}

interface StyleCategory {
  styleCategoryId: number;
  categoryName: string;
  displayName: string;
  description: string;
  isActive: boolean;
  styleImages: Array<{
    styleImageId: number;
    imageUrl: string;
    imageName: string;
    description: string;
    displayOrder: number;
  }>;
}

interface UserStylePreference {
  styleCategoryId: number;
  categoryName: string;
  displayName: string;
  description: string;
}

const MainPage = () => {
    const navigate = useNavigate();
    const { user, isLoggedIn, initializeFromToken } = useAuthStore();
    const [hasStylePreferences, setHasStylePreferences] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(true);
    const [recommendedSets, setRecommendedSets] = useState<RecommendedSet[]>([]);
    const [profileImage, setProfileImage] = useState<string>('https://oq-bucket-01.s3.ap-northeast-2.amazonaws.com/model-images/model_user-3_1757385613404_252acb72.jpg?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Date=20250915T081045Z&X-Amz-SignedHeaders=host&X-Amz-Credential=AKIA5HMEHR4HRSVPNY47%2F20250915%2Fap-northeast-2%2Fs3%2Faws4_request&X-Amz-Expires=3600&X-Amz-Signature=90c66e1a958cf4e26a0fad2c502032016fb2125aad47c6bd7775c8f622134568');
    const [userStyles, setUserStyles] = useState<UserStylePreference[]>([]);
    const [styleCategories, setStyleCategories] = useState<StyleCategory[]>([]);

    const BASE_URL = import.meta.env.VITE_API_BASE_URL;
    const accessToken = localStorage.getItem("accessToken");

    useEffect(() => {
        const initializeAuth = async () => {
            if (accessToken && !user) {
                await initializeFromToken();
            }
            checkStylePreferenceStatus();
            fetchUserStyles();
            fetchStyleCategories();
            fetchRecommendedSets();
        };

        initializeAuth();
    }, [accessToken, user, initializeFromToken]);

    const fetchUserStyles = async () => {
        if (!accessToken) return;

        try {
            const response = await fetch('/api/styles/preferences/me', {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${accessToken}`,
                },
            });

            if (response.ok) {
                const styles = await response.json();
                setUserStyles(styles);
            } else if (response.status === 403 || response.status === 404) {
                console.log('사용자 스타일 조회 실패 - 목업 데이터 사용');
                // 에러시 목업 데이터 사용
                const mockUserStyles: UserStylePreference[] = [
                    {
                        styleCategoryId: 1,
                        categoryName: 'CASUAL',
                        displayName: '캐주얼',
                        description: '편안하고 일상적인 스타일'
                    },
                    {
                        styleCategoryId: 2,
                        categoryName: 'STREET',
                        displayName: '스트릿',
                        description: '개성 있고 트렌디한 스타일'
                    },
                    {
                        styleCategoryId: 6,
                        categoryName: 'MODERN',
                        displayName: '모던',
                        description: '세련되고 현대적인 스타일'
                    }
                ];
                setUserStyles(mockUserStyles);
            }
        } catch (error) {
            console.error('사용자 스타일 조회 중 오류:', error);
        }
    };

    const fetchStyleCategories = async () => {
        try {
            const response = await fetch('/api/styles/categories');
            if (response.ok) {
                const categories = await response.json();
                setStyleCategories(categories);
            } else if (response.status === 403) {
                console.log('스타일 카테고리 API 권한 오류 - 목업 데이터 사용');
                // 403 에러시 목업 데이터 사용
                const mockCategories: StyleCategory[] = [
                    {
                        styleCategoryId: 1,
                        categoryName: 'CASUAL',
                        displayName: '캐주얼',
                        description: '편안하고 일상적인 스타일',
                        isActive: true,
                        styleImages: [{
                            styleImageId: 1,
                            imageUrl: 'https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?w=400&h=400&fit=crop',
                            imageName: '캐주얼 스타일',
                            description: '편안한 일상 룩',
                            displayOrder: 0
                        }]
                    },
                    {
                        styleCategoryId: 2,
                        categoryName: 'STREET',
                        displayName: '스트릿',
                        description: '개성 있고 트렌디한 스타일',
                        isActive: true,
                        styleImages: [{
                            styleImageId: 2,
                            imageUrl: 'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=400&h=400&fit=crop',
                            imageName: '스트릿 스타일',
                            description: '트렌디한 스트릿 룩',
                            displayOrder: 0
                        }]
                    },
                    {
                        styleCategoryId: 6,
                        categoryName: 'MODERN',
                        displayName: '모던',
                        description: '세련되고 현대적인 스타일',
                        isActive: true,
                        styleImages: [{
                            styleImageId: 6,
                            imageUrl: 'https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?w=400&h=400&fit=crop',
                            imageName: '모던 스타일',
                            description: '세련된 모던 룩',
                            displayOrder: 0
                        }]
                    }
                ];
                setStyleCategories(mockCategories);
            }
        } catch (error) {
            console.error('스타일 카테고리 조회 중 오류:', error);
        }
    };

    const fetchRecommendedSets = async () => {
        const mockSets: RecommendedSet[] = [
            {
                id: 1,
                setName: '캐주얼 데일리 룩',
                top: {
                    id: 1,
                    name: '화이트 코튼 셔츠',
                    imageUrl: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=300&h=400&fit=crop',
                    category: 'top',
                    brand: 'ZARA',
                    price: 49000
                },
                bottom: {
                    id: 2,
                    name: '네이비 슬림핏 진',
                    imageUrl: 'https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?w=300&h=400&fit=crop',
                    category: 'bottom',
                    brand: 'H&M',
                    price: 79000
                },
                style: 'CASUAL'
            },
            {
                id: 2,
                setName: '모던 오피스 룩',
                top: {
                    id: 3,
                    name: '블랙 블레이저',
                    imageUrl: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=300&h=400&fit=crop',
                    category: 'top',
                    brand: 'UNIQLO',
                    price: 129000
                },
                bottom: {
                    id: 4,
                    name: '차콜 슬랙스',
                    imageUrl: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=300&h=400&fit=crop',
                    category: 'bottom',
                    brand: 'COS',
                    price: 89000
                },
                style: 'FORMAL'
            },
            {
                id: 3,
                setName: '스트릿 패션 룩',
                top: {
                    id: 5,
                    name: '오버사이즈 후디',
                    imageUrl: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=300&h=400&fit=crop',
                    category: 'top',
                    brand: 'SUPREME',
                    price: 159000
                },
                bottom: {
                    id: 6,
                    name: '카고 팬츠',
                    imageUrl: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=300&h=400&fit=crop',
                    category: 'bottom',
                    brand: 'CARHARTT',
                    price: 119000
                },
                style: 'STREET'
            }
        ];
        setRecommendedSets(mockSets);
    };

    const checkStylePreferenceStatus = async () => {
        if (!accessToken) {
            setHasStylePreferences(false);
            setLoading(false);
            return;
        }

        try {
            const response = await fetch('/api/styles/preferences/me/status', {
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
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
            <div className="container mx-auto px-4 py-8">
                <div className="flex justify-between items-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-800">내 스타일 옷장</h1>
                    <div className="flex items-center space-x-2">
                        <button
                            type="button"
                            onClick={handleUserInfo}
                            className="px-4 py-2 text-sm font-medium text-white bg-green-500 rounded-md hover:bg-green-600 transition-colors"
                        >
                            내 회원 정보
                        </button>
                        {user && user.role === 'admin' && (
                            <button
                                type="button"
                                onClick={handleAdminPage}
                                className="px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-md hover:bg-red-600 transition-colors"
                            >
                                관리자 페이지
                            </button>
                        )}
                    </div>
                </div>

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