import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import StyleCategorySelector from '../components/StyleCategorySelector';
import useAuthStore from '../stores/authStore';
import OQ_Logo from '../assets/characters/OQ_Logo_2.png'

// 기능 구현 후 삭제요망
import top1 from '../assets/sample/top1.png';
import bot1 from '../assets/sample/bot1.png';
import per1 from '../assets/sample/per1.png';
import result1 from '../assets/sample/result1.jpg';
// 삭제요망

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
  // 완성된 피팅 이미지 URL 추가
  fittedImageUrl: string;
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
    const { user, isLoggedIn, initializeFromToken, logout } = useAuthStore();
    const [hasStylePreferences, setHasStylePreferences] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(true);
    const [recommendedSets, setRecommendedSets] = useState<RecommendedSet[]>([]);
    const [profileImage, setProfileImage] = useState<string>('');
    const [userStyles, setUserStyles] = useState<UserStylePreference[]>([]);
    const [styleCategories, setStyleCategories] = useState<StyleCategory[]>([]);
    const [showStyleSelector, setShowStyleSelector] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [selectedSet, setSelectedSet] = useState<RecommendedSet | null>(null);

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

    useEffect(() => {
        if (user?.modelImg) {
            setProfileImage(user.modelImg);
        } else {
            // 기본 이미지 사용
            setProfileImage(per1);
        }
    }, [user]);

    const fetchUserStyles = async () => {
        if (!accessToken) return;

        try {
            const response = await fetch(`${BASE_URL}/api/styles/preferences/me`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${accessToken}`,
                },
            });

            if (response.ok) {
                const styles = await response.json();
                setUserStyles(styles);
            } else {
                console.error('사용자 스타일 조회 실패:', response.status, response.statusText);
                setUserStyles([]); // 빈 배열로 설정
            }
        } catch (error) {
            console.error('사용자 스타일 조회 중 오류:', error);
            setUserStyles([]); // 빈 배열로 설정
        }
    };

    const fetchStyleCategories = async () => {
        try {
            const response = await fetch(`${BASE_URL}/api/styles/categories`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
                },
            });

            if (response.ok) {
                const categories = await response.json();
                setStyleCategories(categories);
            } else {
                console.error('스타일 카테고리 API 호출 실패:', response.status, response.statusText);
                throw new Error(`API 호출 실패: ${response.status}`);
            }
        } catch (error) {
            console.error('스타일 카테고리 조회 중 오류:', error);
            setStyleCategories([]); // 빈 배열로 설정
        }
    };

    const fetchRecommendedSets = async () => {
        const mockSets: RecommendedSet[] = [
            {
                id: 1,
                setName: '캐주얼 데일리 룩',
                top: {
                    id: 1,
                    name: '카라 맨투맨',
                    imageUrl: top1,
                    category: 'top',
                },
                bottom: {
                    id: 2,
                    name: '네이비 와이드 진',
                    imageUrl: bot1,
                    category: 'bottom',
                },
                style: 'CASUAL',
                fittedImageUrl: result1,
            },
            // {
            //     id: 2,
            //     setName: '모던 오피스 룩',
            //     top: {
            //         id: 3,
            //         name: '블랙 블레이저',
            //         imageUrl: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=300&h=400&fit=crop',
            //         category: 'top',
            //         brand: 'UNIQLO',
            //         price: 129000
            //     },
            //     bottom: {
            //         id: 4,
            //         name: '차콜 슬랙스',
            //         imageUrl: 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=300&h=400&fit=crop',
            //         category: 'bottom',
            //         brand: 'COS',
            //         price: 89000
            //     },
            //     style: 'FORMAL'
            // },
            // {
            //     id: 3,
            //     setName: '스트릿 패션 룩',
            //     top: {
            //         id: 5,
            //         name: '오버사이즈 후디',
            //         imageUrl: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=300&h=400&fit=crop',
            //         category: 'top',
            //         brand: 'SUPREME',
            //         price: 159000
            //     },
            //     bottom: {
            //         id: 6,
            //         name: '카고 팬츠',
            //         imageUrl: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=300&h=400&fit=crop',
            //         category: 'bottom',
            //         brand: 'CARHARTT',
            //         price: 119000
            //     },
            //     style: 'STREET'
            // }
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
        setShowStyleSelector(false);
        // 스타일 선택 완료 후 다시 로드
        fetchUserStyles();
        alert('스타일 선호도가 저장되었습니다!');
    };

    const handleSkipStyleSelection = () => {
        setShowStyleSelector(false);
    };

    const handleOpenStyleSelector = () => {
        setShowStyleSelector(true);
    };


    const handleLogOut = async () => {
    try {
        // 1. zustand 스토어에서 로그아웃 처리 (localStorage 삭제 + 상태 초기화)
        logout();

        // 2. (선택) 서버 로그아웃 API 호출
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
            <div className="min-h-screen flex items-center justify-center bg-white dark:bg-dark-bg">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-gray-200 dark:border-gray-700 border-t-black dark:border-t-white rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-500 dark:text-gray-400">스타일 로딩 중...</p>
                </div>
            </div>
        );
    }

    if (showStyleSelector) {
        return (
            <StyleCategorySelector
                onComplete={handleStyleSelectionComplete}
                onSkip={handleSkipStyleSelection}
            />
        );
    }


    return (
        <div style={{ minHeight: '100vh', backgroundColor: '#ffffff', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
            {/* === 상단 네비게이션 바 === */}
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
                    {/* 왼쪽: 브랜드 */}
                    <div style={{ flex: '1 1 0%', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img
                            src={profileImage}
                            alt="프로필"
                            style={{
                                width: '32px',
                                height: '32px',
                                borderRadius: '50%',
                                objectFit: 'cover'
                            }}
                        />
                        <div>
                            <h1 style={{
                                fontSize: '20px',
                                fontWeight: 'bold',
                                color: '#111827',
                                margin: 0
                            }}>Fashion</h1>
                            <p style={{
                                fontSize: '14px',
                                color: '#6b7280',
                                margin: 0
                            }}>안녕하세요, {user?.name || '사용자'}님</p>
                        </div>
                    </div>
                    {/* 중앙: 로고 이미지 추가 */}
                    <div style={{ flex: '1 1 0%', display: 'flex', justifyContent: 'center' }}>
                        <img
                            src={OQ_Logo} // 이 부분을 로고 이미지의 실제 경로로 바꿔주세요.
                            alt="로고"
                            style={{
                                height: '40px', // 로고의 높이를 원하는 값으로 조정하세요.
                                objectFit: 'contain'
                            }}
                        />
                    </div>

                    {/* 오른쪽: 메뉴 버튼 */}
                    <div style={{ flex: '1 1 0%', display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            style={{
                                padding: '10px 20px',
                                backgroundColor: '#1f2937',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '14px',
                                fontWeight: '500',
                                cursor: 'pointer',
                                transition: 'background-color 0.2s'
                            }}
                            onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#374151'}
                            onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#1f2937'}
                        >
                            메뉴
                        </button>
                    </div>
                </div>
            </header>

            {/* === 사이드 메뉴 === */}
            {isMenuOpen && (
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.5)',
                        zIndex: 50
                    }}
                    onClick={() => setIsMenuOpen(false)}
                >
                    <div
                        style={{
                            position: 'absolute',
                            right: 0,
                            top: 0,
                            height: '100%',
                            width: '300px',
                            backgroundColor: 'white',
                            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        <div style={{ padding: '24px' }}>
                            {/* 메뉴 헤더 */}
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                marginBottom: '24px'
                            }}>
                                <h2 style={{
                                    fontSize: '18px',
                                    fontWeight: 'bold',
                                    margin: 0
                                }}>메뉴</h2>
                                <button
                                    onClick={() => setIsMenuOpen(false)}
                                    style={{
                                        width: '32px',
                                        height: '32px',
                                        backgroundColor: '#f3f4f6',
                                        border: 'none',
                                        borderRadius: '8px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        cursor: 'pointer'
                                    }}
                                >
                                    ✕
                                </button>
                            </div>

                            {/* 프로필 정보 */}
                            <div style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                marginBottom: '24px',
                                padding: '16px',
                                backgroundColor: '#f9fafb',
                                borderRadius: '12px'
                            }}>
                                <img
                                    src={profileImage}
                                    alt="프로필"
                                    style={{
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '50%',
                                        objectFit: 'cover'
                                    }}
                                />
                                <div>
                                    <p style={{
                                        fontWeight: '600',
                                        margin: 0,
                                        fontSize: '14px'
                                    }}>{user?.name || '사용자'}</p>
                                    <p style={{
                                        fontSize: '12px',
                                        color: '#6b7280',
                                        margin: 0
                                    }}>{user?.email || ''}</p>
                                </div>
                            </div>

                            {/* 메뉴 아이템들 */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                <button
                                    onClick={() => { navigate('/me'); setIsMenuOpen(false); }}
                                    style={{
                                        width: '100%',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '12px',
                                        padding: '12px',
                                        border: 'none',
                                        borderRadius: '8px',
                                        backgroundColor: 'transparent',
                                        textAlign: 'left',
                                        cursor: 'pointer',
                                        fontSize: '14px'
                                    }}
                                    onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                                    onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                                >
                                    👤 내 프로필
                                </button>

                                <button
                                    onClick={() => { handleOpenStyleSelector(); setIsMenuOpen(false); }}
                                    style={{
                                        width: '100%',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '12px',
                                        padding: '12px',
                                        border: 'none',
                                        borderRadius: '8px',
                                        backgroundColor: 'transparent',
                                        textAlign: 'left',
                                        cursor: 'pointer',
                                        fontSize: '14px'
                                    }}
                                    onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                                    onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                                >
                                    🎨 스타일 설정
                                </button>

                                <button
                                    onClick={() => { navigate('/chat'); setIsMenuOpen(false); }}
                                    style={{
                                        width: '100%',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '12px',
                                        padding: '12px',
                                        border: 'none',
                                        borderRadius: '8px',
                                        backgroundColor: 'transparent',
                                        textAlign: 'left',
                                        cursor: 'pointer',
                                        fontSize: '14px'
                                    }}
                                    onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f9fafb'}
                                    onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                                >
                                    🤖 AI 스타일 추천
                                </button>

                                {user && user.role === 'admin' && (
                                    <button
                                        onClick={() => { handleAdminPage(); setIsMenuOpen(false); }}
                                        style={{
                                            width: '100%',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '12px',
                                            padding: '12px',
                                            border: 'none',
                                            borderRadius: '8px',
                                            backgroundColor: 'transparent',
                                            textAlign: 'left',
                                            cursor: 'pointer',
                                            fontSize: '14px',
                                            color: '#dc2626'
                                        }}
                                        onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#fef2f2'}
                                        onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                                    >
                                        ⚙️ 관리자 페이지
                                    </button>
                                )}
                            </div>

                            {/* 로그아웃 버튼 */}
                            <div style={{
                                marginTop: '32px',
                                paddingTop: '16px',
                                borderTop: '1px solid #e5e7eb'
                            }}>
                                <button
                                    onClick={() => { handleLogOut(); setIsMenuOpen(false); }}
                                    style={{
                                        width: '100%',
                                        backgroundColor: '#1f2937',
                                        color: 'white',
                                        padding: '12px',
                                        border: 'none',
                                        borderRadius: '8px',
                                        fontWeight: '500',
                                        cursor: 'pointer',
                                        fontSize: '14px'
                                    }}
                                >
                                    로그아웃
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* === 메인 콘텐츠 === */}
            <main style={{
                maxWidth: '1200px',
                margin: '0 auto',
                padding: '32px 24px'
            }}>

                {/* === 가상 피팅 섹션 === */}
                <section style={{
                    backgroundColor: '#f8fafc',
                    borderRadius: '16px',
                    padding: '40px',
                    marginBottom: '48px',
                    textAlign: 'center'
                }}>
                    {/* === 추천 스타일 스와이프 영역 === */}
                    <div style={{
                        marginBottom: '40px'
                    }}>
                        <h3 style={{
                            fontSize: '18px',
                            fontWeight: '600',
                            color: '#1e293b',
                            marginBottom: '20px'
                        }}>{user?.name || '사용자'}님의 옷장</h3>

                        <div
                            className="style-swipe-container"
                            style={{
                                position: 'relative',
                                overflow: 'hidden',
                                borderRadius: '12px',
                                backgroundColor: 'white',
                                padding: '20px',
                                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
                            }}
                        >
                            <div
                                className="horizontal-scroll"
                                style={{
                                    display: 'flex',
                                    gap: '20px',
                                    overflowX: 'auto',
                                    scrollbarWidth: 'none',
                                    msOverflowStyle: 'none',
                                    paddingBottom: '10px'
                                }}
                            >
                                {recommendedSets.map((set, index) => (
                                    <div
                                        key={`style-${set.id}`}
                                        style={{
                                            minWidth: '220px',
                                            backgroundColor: '#ffffff',
                                            borderRadius: '12px',
                                            padding: '16px',
                                            border: selectedSet?.id === set.id ? '2px solid #2563eb' : '2px solid #e2e8f0',
                                            transition: 'all 0.3s',
                                            cursor: 'pointer',
                                            boxShadow: selectedSet?.id === set.id ? '0 8px 24px rgba(37, 99, 235, 0.15)' : '0 2px 8px rgba(0, 0, 0, 0.05)'
                                        }}
                                        onMouseOver={(e) => {
                                            e.currentTarget.style.transform = 'translateY(-4px)';
                                            e.currentTarget.style.boxShadow = '0 12px 24px rgba(0, 0, 0, 0.15)';
                                            e.currentTarget.style.borderColor = '#2563eb';
                                        }}
                                        onMouseOut={(e) => {
                                            e.currentTarget.style.transform = 'translateY(0)';
                                            e.currentTarget.style.boxShadow = 'none';
                                            e.currentTarget.style.borderColor = '#e2e8f0';
                                        }}
                                        onClick={() => setSelectedSet(set)}
                                    >
                                        {/* 스타일 제목 */}
                                        <div style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            marginBottom: '16px'
                                        }}>
                                            <h4 style={{
                                                fontSize: '16px',
                                                fontWeight: '600',
                                                color: '#1e293b',
                                                margin: 0
                                            }}>{set.setName}</h4>
                                            <span style={{
                                                fontSize: '11px',
                                                backgroundColor: '#2563eb',
                                                color: 'white',
                                                padding: '4px 8px',
                                                borderRadius: '12px',
                                                fontWeight: '500'
                                            }}>{set.style}</span>
                                        </div>

                                        {/* 상의/하의 이미지 */}
                                        <div style={{
                                            display: 'flex',
                                            gap: '12px',
                                            marginBottom: '16px'
                                        }}>
                                            <div style={{
                                                flex: 1,
                                                textAlign: 'center'
                                            }}>
                                                <div style={{
                                                    width: '100%',
                                                    height: '80px',
                                                    borderRadius: '8px',
                                                    overflow: 'hidden',
                                                    marginBottom: '6px',
                                                    border: '1px solid #e2e8f0'
                                                }}>
                                                    <img
                                                        src={set.top.imageUrl}
                                                        alt={set.top.name}
                                                        style={{
                                                            width: '100%',
                                                            height: '100%',
                                                            objectFit: 'cover'
                                                        }}
                                                    />
                                                </div>
                                                <p style={{
                                                    fontSize: '12px',
                                                    color: '#64748b',
                                                    margin: '0 0 4px 0',
                                                    fontWeight: '500'
                                                }}>상의</p>
                                                <p style={{
                                                    fontSize: '11px',
                                                    color: '#1e293b',
                                                    margin: 0,
                                                    fontWeight: '600'
                                                }}>{set.top.name}</p>
                                            </div>

                                            <div style={{
                                                flex: 1,
                                                textAlign: 'center'
                                            }}>
                                                <div style={{
                                                    width: '100%',
                                                    height: '80px',
                                                    borderRadius: '8px',
                                                    overflow: 'hidden',
                                                    marginBottom: '6px',
                                                    border: '1px solid #e2e8f0'
                                                }}>
                                                    <img
                                                        src={set.bottom.imageUrl}
                                                        alt={set.bottom.name}
                                                        style={{
                                                            width: '100%',
                                                            height: '100%',
                                                            objectFit: 'cover'
                                                        }}
                                                    />
                                                </div>
                                                <p style={{
                                                    fontSize: '12px',
                                                    color: '#64748b',
                                                    margin: '0 0 4px 0',
                                                    fontWeight: '500'
                                                }}>하의</p>
                                                <p style={{
                                                    fontSize: '11px',
                                                    color: '#1e293b',
                                                    margin: 0,
                                                    fontWeight: '600'
                                                }}>{set.bottom.name}</p>
                                            </div>
                                        </div>


                                        {/* 선택 버튼 */}
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedSet(set);
                                            }}
                                            style={{
                                                width: '100%',
                                                marginTop: '12px',
                                                padding: '10px',
                                                backgroundColor: selectedSet?.id === set.id ? '#2563eb' : 'white',
                                                color: selectedSet?.id === set.id ? 'white' : '#2563eb',
                                                border: '2px solid #2563eb',
                                                borderRadius: '8px',
                                                fontSize: '12px',
                                                fontWeight: '600',
                                                cursor: 'pointer',
                                                transition: 'all 0.2s'
                                            }}
                                            onMouseOver={(e) => {
                                                if (selectedSet?.id !== set.id) {
                                                    (e.target as HTMLElement).style.backgroundColor = '#2563eb';
                                                    (e.target as HTMLElement).style.color = 'white';
                                                }
                                            }}
                                            onMouseOut={(e) => {
                                                if (selectedSet?.id !== set.id) {
                                                    (e.target as HTMLElement).style.backgroundColor = 'white';
                                                    (e.target as HTMLElement).style.color = '#2563eb';
                                                }
                                            }}
                                        >
                                            {selectedSet?.id === set.id ? '✓ 선택됨' : '가상 피팅 해보기'}
                                        </button>
                                    </div>
                                ))}
                            </div>

                            {/* 스와이프 힌트 */}
                            <div style={{
                                position: 'absolute',
                                bottom: '8px',
                                right: '12px',
                                fontSize: '10px',
                                color: '#94a3b8',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '4px'
                            }}>
                                <span>좌우로 스와이프</span>
                                <span style={{ fontSize: '12px' }}>←→</span>
                            </div>
                        </div>
                    </div>

                    <h2 style={{
                        fontSize: '24px',
                        fontWeight: 'bold',
                        color: '#1e293b',
                        marginBottom: '32px'
                    }}>{user?.name || '사용자'}님의 피팅룸</h2>

                    {/* 가상 피팅 영역 */}
                    <div style={{
                        position: 'relative',
                        width: '100%',
                        maxWidth: '400px',
                        height: '600px',
                        margin: '0 auto',
                        backgroundColor: 'white',
                        borderRadius: '16px',
                        overflow: 'hidden',
                        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
                    }}>
                        {/* 사용자 이미지 배경 */}
                        <div style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            background: `url(${profileImage}) center/cover no-repeat`,
                            filter: 'brightness(0.8)'
                        }} />
                        {/* 선택된 세트의 완성된 피팅 이미지 */}
                        {selectedSet && (
                            <img 
                                src={selectedSet.fittedImageUrl} // <-- 여기를 변경합니다!
                                
                                style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover', // 전체 영역을 채우도록 cover 사용
                                    zIndex: 10,
                                }}
                            />
                        )}

                        {/* 오버레이 그라디언트 */}
                        <div style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            background: 'linear-gradient(rgba(0,0,0,0.1), rgba(0,0,0,0.3))'
                        }} />

                        {/* 가로 스크롤 세트 선택 영역 */}
                        <div style={{
                            position: 'absolute',
                            bottom: '20px',
                            left: '0',
                            right: '0',
                            height: '140px',
                            padding: '0 20px',
                            display: 'flex',
                            alignItems: 'center'
                        }}>
                            <div
                                className="horizontal-scroll"
                                style={{
                                display: 'flex',
                                gap: '16px',
                                overflowX: 'auto',
                                scrollbarWidth: 'none',
                                msOverflowStyle: 'none',
                                paddingBottom: '10px',
                                width: '100%'
                            }}>

                            </div>
                        </div>

                        {/* 사용자 이름 */}
                        <div style={{
                            position: 'absolute',
                            top: '20px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            backgroundColor: 'rgba(255, 255, 255, 0.9)',
                            backdropFilter: 'blur(10px)',
                            padding: '8px 16px',
                            borderRadius: '20px',
                            color: '#1e293b',
                            fontSize: '14px',
                            fontWeight: '600'
                        }}>
                            {user?.name || '사용자'}님의 스타일
                        </div>

                    </div>

                    {/* 세트 선택 안내 */}
                    <div style={{
                        marginTop: '2px',
                        padding: '20px',
                    }}>
                        <button
                                onClick={() => setSelectedSet(null)}
                                style={{
                                    padding: '12px 40px',
                                    backgroundColor: '#f3f4f6',
                                    color: '#374151',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '20px',
                                    cursor: 'pointer',
                                    transition: 'background-color 0.2s'
                                }}
                                onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#e5e7eb'}
                                onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#f3f4f6'}
                            >
                                <span style={{fontSize: '24px'}}>초기화</span>
                        </button>
                    </div>
                </section>

                {/* === AI 추천 배너 === */}
                <div style={{
                    backgroundColor: '#2563eb',
                    borderRadius: '12px',
                    padding: '32px',
                    marginBottom: '48px',
                    textAlign: 'center'
                }}>
                    <h2 style={{
                        fontSize: '28px',
                        fontWeight: 'bold',
                        color: 'white',
                        margin: '0 0 8px 0'
                    }}>새로운 AI 스타일 추천</h2>
                    <p style={{
                        color: 'rgba(255, 255, 255, 0.8)',
                        marginBottom: '24px',
                        fontSize: '16px'
                    }}>AI와 대화하며 더 많은 스타일을 발견해보세요</p>
                    <button
                        onClick={() => navigate('/chat')}
                        style={{
                            backgroundColor: 'white',
                            color: '#2563eb',
                            padding: '16px 32px',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '16px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            transition: 'transform 0.2s'
                        }}
                        onMouseOver={(e) => (e.target as HTMLElement).style.transform = 'translateY(-2px)'}
                        onMouseOut={(e) => (e.target as HTMLElement).style.transform = 'translateY(0)'}
                    >
                        지금 추천받기
                    </button>
                </div>

               
            </main>

            {/* === 하단 네비게이션 === */}
            <nav style={{
                backgroundColor: 'white',
                borderTop: '1px solid #e5e7eb',
                padding: '16px 24px',
                marginTop: '64px'
            }}>
                <div style={{
                    maxWidth: '1200px',
                    margin: '0 auto',
                    display: 'flex',
                    justifyContent: 'center',
                    gap: '32px'
                }}>
                    <button style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '12px 20px',
                        backgroundColor: '#2563eb',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '500',
                        cursor: 'pointer'
                    }}>
                        🏠 홈
                    </button>

                    <button style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '12px 20px',
                        backgroundColor: 'transparent',
                        color: '#6b7280',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        cursor: 'pointer',
                        transition: 'color 0.2s'
                    }}
                    onMouseOver={(e) => (e.target as HTMLElement).style.color = '#111827'}
                    onMouseOut={(e) => (e.target as HTMLElement).style.color = '#6b7280'}
                    >
                        🔍 검색
                    </button>

                    <button style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '12px 20px',
                        backgroundColor: 'transparent',
                        color: '#6b7280',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        cursor: 'pointer',
                        transition: 'color 0.2s'
                    }}
                    onMouseOver={(e) => (e.target as HTMLElement).style.color = '#111827'}
                    onMouseOut={(e) => (e.target as HTMLElement).style.color = '#6b7280'}
                    >
                        ❤️ 찜
                    </button>

                    <button
                        onClick={() => navigate('/me')}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '12px 20px',
                            backgroundColor: 'transparent',
                            color: '#6b7280',
                            border: 'none',
                            borderRadius: '8px',
                            fontSize: '14px',
                            cursor: 'pointer',
                            transition: 'color 0.2s'
                        }}
                        onMouseOver={(e) => (e.target as HTMLElement).style.color = '#111827'}
                        onMouseOut={(e) => (e.target as HTMLElement).style.color = '#6b7280'}
                    >
                        👤 마이
                    </button>
                </div>
            </nav>

            {/* 스크롤바 숨기기 스타일 */}
            <style>{`
                .horizontal-scroll::-webkit-scrollbar {
                    display: none;
                }
                .horizontal-scroll {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}</style>
        </div>
    )
}

export default MainPage;