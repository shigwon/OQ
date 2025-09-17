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
            setProfileImage('https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=400&h=400&fit=crop');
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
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

                    {/* 오른쪽: 메뉴 버튼 */}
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
                        }}>오늘의 AI 스타일 추천</h3>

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
                    }}>가상 피팅</h2>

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
                                {recommendedSets.map((set, index) => (
                                    <div
                                        key={set.id}
                                        onClick={() => setSelectedSet(set)}
                                        style={{
                                            minWidth: '100px',
                                            backgroundColor: 'rgba(255, 255, 255, 0.95)',
                                            borderRadius: '12px',
                                            padding: '12px',
                                            cursor: 'pointer',
                                            border: selectedSet?.id === set.id ? '3px solid #2563eb' : '2px solid rgba(255, 255, 255, 0.5)',
                                            boxShadow: selectedSet?.id === set.id ? '0 8px 24px rgba(37, 99, 235, 0.4)' : '0 4px 12px rgba(0, 0, 0, 0.2)',
                                            transition: 'all 0.3s',
                                            transform: selectedSet?.id === set.id ? 'scale(1.05)' : 'scale(1)',
                                            backdropFilter: 'blur(10px)'
                                        }}
                                        onMouseOver={(e) => {
                                            if (selectedSet?.id !== set.id) {
                                                e.currentTarget.style.transform = 'scale(1.02)';
                                                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 1)';
                                            }
                                        }}
                                        onMouseOut={(e) => {
                                            if (selectedSet?.id !== set.id) {
                                                e.currentTarget.style.transform = 'scale(1)';
                                                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.95)';
                                            }
                                        }}
                                    >
                                        {/* 세트 이름 */}
                                        <p style={{
                                            fontSize: '10px',
                                            fontWeight: '600',
                                            color: '#1e293b',
                                            margin: '0 0 8px 0',
                                            textAlign: 'center'
                                        }}>{set.setName}</p>

                                        {/* 상의/하의 미니 이미지 */}
                                        <div style={{
                                            display: 'flex',
                                            gap: '4px',
                                            justifyContent: 'center'
                                        }}>
                                            <div style={{
                                                width: '35px',
                                                height: '45px',
                                                borderRadius: '6px',
                                                overflow: 'hidden',
                                                border: '1px solid #e5e7eb'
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
                                            <div style={{
                                                width: '35px',
                                                height: '45px',
                                                borderRadius: '6px',
                                                overflow: 'hidden',
                                                border: '1px solid #e5e7eb'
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
                                        </div>

                                        {/* 선택 표시 */}
                                        {selectedSet?.id === set.id && (
                                            <div style={{
                                                position: 'absolute',
                                                top: '-4px',
                                                right: '-4px',
                                                width: '20px',
                                                height: '20px',
                                                backgroundColor: '#2563eb',
                                                borderRadius: '50%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                color: 'white',
                                                fontSize: '12px',
                                                fontWeight: 'bold'
                                            }}>
                                                ✓
                                            </div>
                                        )}
                                    </div>
                                ))}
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

                        {/* 현재 선택된 세트 정보 */}
                        {selectedSet && (
                            <div style={{
                                position: 'absolute',
                                top: '60px',
                                left: '20px',
                                right: '20px',
                                backgroundColor: 'rgba(37, 99, 235, 0.9)',
                                backdropFilter: 'blur(10px)',
                                padding: '12px',
                                borderRadius: '12px',
                                color: 'white'
                            }}>
                                <p style={{
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    margin: '0 0 4px 0',
                                    textAlign: 'center'
                                }}>{selectedSet.setName}</p>
                                <p style={{
                                    fontSize: '12px',
                                    margin: 0,
                                    textAlign: 'center',
                                    opacity: 0.9
                                }}>{selectedSet.top.name} + {selectedSet.bottom.name}</p>
                            </div>
                        )}
                    </div>

                    {/* 세트 선택 안내 */}
                    <div style={{
                        marginTop: '24px',
                        padding: '20px',
                        backgroundColor: 'white',
                        borderRadius: '12px',
                        border: '1px solid #e5e7eb'
                    }}>
                        <h3 style={{
                            fontSize: '16px',
                            fontWeight: '600',
                            color: '#1e293b',
                            marginBottom: '12px',
                            textAlign: 'center'
                        }}>추천 세트 선택</h3>

                        <p style={{
                            fontSize: '14px',
                            color: '#64748b',
                            margin: '0 0 16px 0',
                            textAlign: 'center'
                        }}>
                            아래 세트들을 좌우로 스크롤하며 선택하세요
                        </p>

                        {selectedSet && (
                            <div style={{
                                padding: '16px',
                                backgroundColor: '#f8fafc',
                                borderRadius: '8px',
                                marginBottom: '16px'
                            }}>
                                <p style={{
                                    fontSize: '14px',
                                    fontWeight: '600',
                                    color: '#1e293b',
                                    margin: '0 0 8px 0',
                                    textAlign: 'center'
                                }}>선택된 세트: {selectedSet.setName}</p>
                                <div style={{
                                    display: 'flex',
                                    justifyContent: 'center',
                                    gap: '20px',
                                    fontSize: '12px',
                                    color: '#64748b'
                                }}>
                                    <span>상의: {selectedSet.top.name}</span>
                                    <span>하의: {selectedSet.bottom.name}</span>
                                </div>
                            </div>
                        )}

                        <div style={{
                            display: 'flex',
                            gap: '12px',
                            justifyContent: 'center'
                        }}>
                            <button
                                onClick={() => setSelectedSet(null)}
                                style={{
                                    padding: '8px 16px',
                                    backgroundColor: '#f3f4f6',
                                    color: '#374151',
                                    border: 'none',
                                    borderRadius: '6px',
                                    fontSize: '12px',
                                    cursor: 'pointer',
                                    transition: 'background-color 0.2s'
                                }}
                                onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#e5e7eb'}
                                onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#f3f4f6'}
                            >
                                초기화
                            </button>

                            {selectedSet && (
                                <button
                                    onClick={() => {
                                        alert(`${selectedSet.setName} 세트가 저장되었습니다!`);
                                    }}
                                    style={{
                                        padding: '8px 16px',
                                        backgroundColor: '#2563eb',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '6px',
                                        fontSize: '12px',
                                        fontWeight: '500',
                                        cursor: 'pointer',
                                        transition: 'background-color 0.2s'
                                    }}
                                    onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#1d4ed8'}
                                    onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#2563eb'}
                                >
                                    세트 저장
                                </button>
                            )}
                        </div>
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

                {/* === 내 스타일 === */}
                <section style={{ marginBottom: '64px' }}>
                    <h2 style={{
                        fontSize: '24px',
                        fontWeight: 'bold',
                        color: '#111827',
                        marginBottom: '24px'
                    }}>내 스타일 프리퍼런스</h2>

                    {userStyles.length > 0 ? (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                            gap: '20px'
                        }}>
                            {userStyles.map((style) => {
                                const category = styleCategories.find(cat => cat.styleCategoryId === style.styleCategoryId);
                                const image = category?.styleImages?.[0];

                                return (
                                    <div
                                        key={style.styleCategoryId}
                                        style={{
                                            backgroundColor: 'white',
                                            border: '1px solid #e5e7eb',
                                            borderRadius: '12px',
                                            overflow: 'hidden',
                                            transition: 'box-shadow 0.3s',
                                            cursor: 'pointer'
                                        }}
                                        onMouseOver={(e) => (e.target as HTMLElement).style.boxShadow = '0 10px 25px rgba(0, 0, 0, 0.1)'}
                                        onMouseOut={(e) => (e.target as HTMLElement).style.boxShadow = 'none'}
                                    >
                                        <div style={{ aspectRatio: '1' }}>
                                            {image ? (
                                                <img
                                                    src={image.imageUrl}
                                                    alt={style.displayName}
                                                    style={{
                                                        width: '100%',
                                                        height: '100%',
                                                        objectFit: 'cover'
                                                    }}
                                                />
                                            ) : (
                                                <div style={{
                                                    width: '100%',
                                                    height: '100%',
                                                    backgroundColor: '#f3f4f6',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    fontSize: '32px'
                                                }}>
                                                    ✨
                                                </div>
                                            )}
                                        </div>
                                        <div style={{ padding: '16px', textAlign: 'center' }}>
                                            <p style={{
                                                fontWeight: '500',
                                                color: '#111827',
                                                margin: 0,
                                                fontSize: '14px'
                                            }}>{style.displayName}</p>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div style={{
                            backgroundColor: '#f9fafb',
                            border: '2px dashed #d1d5db',
                            borderRadius: '12px',
                            padding: '64px 32px',
                            textAlign: 'center'
                        }}>
                            <div style={{
                                width: '80px',
                                height: '80px',
                                backgroundColor: '#e5e7eb',
                                borderRadius: '12px',
                                margin: '0 auto 24px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '32px'
                            }}>
                                🎨
                            </div>
                            <h3 style={{
                                fontSize: '20px',
                                fontWeight: '600',
                                color: '#111827',
                                marginBottom: '12px'
                            }}>스타일을 설정해보세요</h3>
                            <p style={{
                                color: '#6b7280',
                                marginBottom: '32px',
                                fontSize: '16px'
                            }}>당신만의 특별한 스타일 프리퍼런스를 만들어보세요</p>
                            <button
                                onClick={handleOpenStyleSelector}
                                style={{
                                    backgroundColor: '#2563eb',
                                    color: 'white',
                                    padding: '16px 32px',
                                    border: 'none',
                                    borderRadius: '8px',
                                    fontSize: '16px',
                                    fontWeight: '600',
                                    cursor: 'pointer'
                                }}
                            >
                                시작하기
                            </button>
                        </div>
                    )}
                </section>

                {/* === 추천 코디 === */}
                <section>
                    <h2 style={{
                        fontSize: '24px',
                        fontWeight: 'bold',
                        color: '#111827',
                        marginBottom: '24px'
                    }}>AI 추천 코디네이션</h2>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                        gap: '24px'
                    }}>
                        {recommendedSets.map((set) => (
                            <div
                                key={set.id}
                                style={{
                                    backgroundColor: 'white',
                                    border: '1px solid #e5e7eb',
                                    borderRadius: '12px',
                                    overflow: 'hidden',
                                    transition: 'box-shadow 0.3s'
                                }}
                                onMouseOver={(e) => (e.target as HTMLElement).style.boxShadow = '0 10px 25px rgba(0, 0, 0, 0.1)'}
                                onMouseOut={(e) => (e.target as HTMLElement).style.boxShadow = 'none'}
                            >
                                <div style={{
                                    padding: '20px',
                                    borderBottom: '1px solid #f3f4f6',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between'
                                }}>
                                    <h3 style={{
                                        fontSize: '18px',
                                        fontWeight: '600',
                                        color: '#111827',
                                        margin: 0
                                    }}>{set.setName}</h3>
                                    <span style={{
                                        fontSize: '12px',
                                        backgroundColor: '#f3f4f6',
                                        padding: '4px 12px',
                                        borderRadius: '20px',
                                        color: '#6b7280',
                                        fontWeight: '500'
                                    }}>{set.style}</span>
                                </div>

                                <div style={{
                                    display: 'grid',
                                    gridTemplateColumns: '1fr 1fr'
                                }}>
                                    <div style={{ padding: '20px' }}>
                                        <img
                                            src={set.top.imageUrl}
                                            alt={set.top.name}
                                            style={{
                                                width: '100%',
                                                aspectRatio: '3/4',
                                                objectFit: 'cover',
                                                borderRadius: '8px',
                                                marginBottom: '12px'
                                            }}
                                        />
                                        <p style={{
                                            fontSize: '14px',
                                            fontWeight: '500',
                                            color: '#111827',
                                            margin: '0 0 4px 0'
                                        }}>{set.top.name}</p>
                                        <p style={{
                                            fontSize: '12px',
                                            color: '#6b7280',
                                            margin: 0
                                        }}>{set.top.brand}</p>
                                    </div>
                                    <div style={{ padding: '20px' }}>
                                        <img
                                            src={set.bottom.imageUrl}
                                            alt={set.bottom.name}
                                            style={{
                                                width: '100%',
                                                aspectRatio: '3/4',
                                                objectFit: 'cover',
                                                borderRadius: '8px',
                                                marginBottom: '12px'
                                            }}
                                        />
                                        <p style={{
                                            fontSize: '14px',
                                            fontWeight: '500',
                                            color: '#111827',
                                            margin: '0 0 4px 0'
                                        }}>{set.bottom.name}</p>
                                        <p style={{
                                            fontSize: '12px',
                                            color: '#6b7280',
                                            margin: 0
                                        }}>{set.bottom.brand}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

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