import { useNavigate } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import StyleCategorySelector from '../components/StyleCategorySelector';
import useAuthStore from '../stores/authStore';
import OQ_Logo from '../assets/logos/OQ_Logo_2.png'

// Swiper imports
import { Swiper, SwiperSlide } from 'swiper/react';
import { EffectCoverflow, Pagination, Navigation } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';

// 기능 구현 후 삭제요망
import top1 from '../assets/samples/top1.png';
import bot1 from '../assets/samples/bot1.png';
import per1 from '../assets/samples/per1.png';
import result1 from '../assets/samples/result1.jpg';
// 삭제요망

// 마네킹 이미지들
import femaleHeapGirl from '../assets/mannequins/female/heap girl.jpg';
import maleModel from '../assets/mannequins/male/model_user-3_1757383469300_15cb9f01.jpg';
import maleMannequin from '../assets/mannequins/male/man_mannequin.png';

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
    const { user, isLoggedIn, initializeFromToken, logout, updateUserModelImage } = useAuthStore();
    const [hasStylePreferences, setHasStylePreferences] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(true);
    const [recommendedSets, setRecommendedSets] = useState<RecommendedSet[]>([]);
    const [forceUpdate, setForceUpdate] = useState(0);

    // user.modelImg를 직접 사용하되, 강제 업데이트 트리거 추가
    const displayImage = user?.modelImg || per1;

    useEffect(() => {
        console.log('displayImage 변경됨:', displayImage);
        console.log('user?.modelImg:', user?.modelImg);
    }, [displayImage, user?.modelImg]);
    const [userStyles, setUserStyles] = useState<UserStylePreference[]>([]);
    const [styleCategories, setStyleCategories] = useState<StyleCategory[]>([]);
    const [showStyleSelector, setShowStyleSelector] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [selectedSet, setSelectedSet] = useState<RecommendedSet | null>(null);
    const [showImageOptions, setShowImageOptions] = useState(false);
    const [showMannequinModal, setShowMannequinModal] = useState(false);
    const [imageLoading, setImageLoading] = useState(false);
    const swiperRef = useRef<SwiperType | null>(null);

    const BASE_URL = import.meta.env.VITE_API_BASE_URL;
    const accessToken = localStorage.getItem("accessToken");

    // 마네킹 데이터
    const mannequins = [
        {
            id: 1,
            name: '여성 마네킹',
            image: femaleHeapGirl,
            gender: 'female'
        },
        {
            id: 2,
            name: '남성 마네킹',
            image: maleMannequin,
            gender: 'male'
        },
        {
            id: 3,
            name: '남성 모델',
            image: maleModel,
            gender: 'male'
        }
    ];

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
            {
                id: 2,
                setName: '모던 오피스 룩',
                top: {
                    id: 3,
                    name: '블랙 블레이저',
                    imageUrl: top1, // 임시로 같은 이미지 사용
                    category: 'top',
                },
                bottom: {
                    id: 4,
                    name: '차콜 슬랙스',
                    imageUrl: bot1, // 임시로 같은 이미지 사용
                    category: 'bottom',
                },
                style: 'FORMAL',
                fittedImageUrl: result1, // 임시로 같은 이미지 사용
            },
            {
                id: 3,
                setName: '스트릿 패션 룩',
                top: {
                    id: 5,
                    name: '오버사이즈 후디',
                    imageUrl: top1, // 임시로 같은 이미지 사용
                    category: 'top',
                },
                bottom: {
                    id: 6,
                    name: '카고 팬츠',
                    imageUrl: bot1, // 임시로 같은 이미지 사용
                    category: 'bottom',
                },
                style: 'STREET',
                fittedImageUrl: result1, // 임시로 같은 이미지 사용
            },
            {
                id: 4,
                setName: '로맨틱 데이트 룩',
                top: {
                    id: 7,
                    name: '화이트 블라우스',
                    imageUrl: top1, // 임시로 같은 이미지 사용
                    category: 'top',
                },
                bottom: {
                    id: 8,
                    name: '미디 스커트',
                    imageUrl: bot1, // 임시로 같은 이미지 사용
                    category: 'bottom',
                },
                style: 'ROMANTIC',
                fittedImageUrl: result1, // 임시로 같은 이미지 사용
            },
            {
                id: 5,
                setName: '스포티 캐주얼 룩',
                top: {
                    id: 9,
                    name: '트랙 재킷',
                    imageUrl: top1, // 임시로 같은 이미지 사용
                    category: 'top',
                },
                bottom: {
                    id: 10,
                    name: '조거 팬츠',
                    imageUrl: bot1, // 임시로 같은 이미지 사용
                    category: 'bottom',
                },
                style: 'SPORTY',
                fittedImageUrl: result1, // 임시로 같은 이미지 사용
            },
            {
                id: 6,
                setName: '빈티지 레트로 룩',
                top: {
                    id: 11,
                    name: '데님 셔츠',
                    imageUrl: top1, // 임시로 같은 이미지 사용
                    category: 'top',
                },
                bottom: {
                    id: 12,
                    name: '하이웨이스트 진',
                    imageUrl: bot1, // 임시로 같은 이미지 사용
                    category: 'bottom',
                },
                style: 'VINTAGE',
                fittedImageUrl: result1, // 임시로 같은 이미지 사용
            },
            {
                id: 7,
                setName: '미니멀 모던 룩',
                top: {
                    id: 13,
                    name: '베이직 티셔츠',
                    imageUrl: top1, // 임시로 같은 이미지 사용
                    category: 'top',
                },
                bottom: {
                    id: 14,
                    name: '스트레이트 팬츠',
                    imageUrl: bot1, // 임시로 같은 이미지 사용
                    category: 'bottom',
                },
                style: 'MINIMAL',
                fittedImageUrl: result1, // 임시로 같은 이미지 사용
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


    const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // 입력 필드 리셋 (같은 파일 다시 선택 가능)
        event.target.value = '';

        // 파일 크기 검증 (5MB 제한)
        if (file.size > 5 * 1024 * 1024) {
            alert('파일 크기는 5MB 이하여야 합니다.');
            return;
        }

        // 파일 타입 검증
        if (!file.type.startsWith('image/')) {
            alert('이미지 파일만 업로드 가능합니다.');
            return;
        }

        // 먼저 로컬 미리보기로 즉시 표시
        const localImageUrl = URL.createObjectURL(file);
        updateUserModelImage(localImageUrl);
        setForceUpdate(prev => prev + 1);
        setImageLoading(true);

        try {
            const formData = new FormData();
            formData.append('file', file);

            console.log('이미지 업로드 시작:', file.name, file.size);

            const response = await fetch(`${BASE_URL}/api/images/model-image`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
                body: formData,
            });

            console.log('업로드 응답 상태:', response.status);

            if (response.ok) {
                const result = await response.json();
                console.log('업로드 성공:', result);

                // S3 업로드 완료 후 페이지 새로고침
                const imageUrlWithTimestamp = `${result.imageUrl}?t=${Date.now()}`;
                console.log('새 이미지 URL 설정:', imageUrlWithTimestamp);

                // 로컬스토리지 업데이트
                const storedUser = localStorage.getItem('user');
                if (storedUser) {
                    const userData = JSON.parse(storedUser);
                    userData.modelImg = imageUrlWithTimestamp;
                    localStorage.setItem('user', JSON.stringify(userData));
                }

                // 로컬 URL 정리
                URL.revokeObjectURL(localImageUrl);
                setImageLoading(false);

                // 페이지 새로고침으로 이미지 즉시 반영
                window.location.reload();

                setShowImageOptions(false);
            } else {
                const errorText = await response.text();
                console.error('업로드 실패:', response.status, errorText);
                setImageLoading(false);
            }
        } catch (error) {
            console.error('이미지 업로드 오류:', error);
            setImageLoading(false);

            // 인증 에러인 경우 로그인 페이지로 리다이렉트
            if (error instanceof Error && error.message.includes('401')) {
                localStorage.removeItem('accessToken');
                localStorage.removeItem('refreshToken');
                localStorage.removeItem('user');
                navigate('/login');
            }
        }
    };

    const handleSelectMannequin = async (mannequinImage: string, mannequinName: string) => {
        try {
            // 1. 캐시 버스팅을 위한 타임스탬프 추가
            const imageUrlWithTimestamp = `${mannequinImage}?t=${Date.now()}`;

            // 2. 로컬 상태 먼저 업데이트 (즉시 UI 반영)
            updateUserModelImage(imageUrlWithTimestamp);

            // 로컬스토리지도 업데이트
            const storedUser = localStorage.getItem('user');
            if (storedUser) {
                const userData = JSON.parse(storedUser);
                userData.modelImg = imageUrlWithTimestamp;
                localStorage.setItem('user', JSON.stringify(userData));
            }

            setForceUpdate(prev => prev + 1);

            // 2. 서버에 마네킹 이미지 업데이트 요청
            const formData = new FormData();

            // 마네킹 이미지를 Blob으로 변환하여 업로드 (원본 이미지 사용)
            const response = await fetch(mannequinImage);
            const blob = await response.blob();
            formData.append('file', blob, `${mannequinName}.jpg`);

            const uploadResponse = await fetch(`${BASE_URL}/api/images/model-image`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
                body: formData,
            });

            if (uploadResponse.ok) {
                const result = await uploadResponse.json();
                console.log('마네킹 이미지 서버 업데이트 성공:', result);

                // S3 URL로 즉시 업데이트 (캐시 버스팅)
                if (result.imageUrl) {
                    const imageUrlWithTimestamp = `${result.imageUrl}?t=${Date.now()}`;

                    // 로컬스토리지 업데이트
                    const storedUser = localStorage.getItem('user');
                    if (storedUser) {
                        const userData = JSON.parse(storedUser);
                        userData.modelImg = imageUrlWithTimestamp;
                        localStorage.setItem('user', JSON.stringify(userData));
                    }

                    // 페이지 새로고침으로 이미지 즉시 반영
                    window.location.reload();
                }
            } else {
                console.error('마네킹 이미지 서버 업데이트 실패:', uploadResponse.status);
            }
        } catch (error) {
            console.error('마네킹 선택 오류:', error);

            // 인증 에러인 경우 로그인 페이지로 리다이렉트
            if (error instanceof Error && error.message.includes('401')) {
                localStorage.removeItem('accessToken');
                localStorage.removeItem('refreshToken');
                localStorage.removeItem('user');
                navigate('/login');
            }
        } finally {
            setShowMannequinModal(false);
            setShowImageOptions(false);
        }
    };

    const handleSetDefaultMannequin = async (mannequinType: string = 'male') => {
        try {
            const response = await fetch(`${BASE_URL}/api/images/default-mannequin?type=${mannequinType}`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            });

            if (response.ok) {
                const result = await response.json();

                // 사용자 상태 업데이트 (캐시 버스팅)
                const imageUrlWithTimestamp = `${result.imageUrl}?t=${Date.now()}`;

                // 기본 마네킹 업데이트
                updateUserModelImage(imageUrlWithTimestamp);
                setForceUpdate(prev => prev + 1);
                setShowImageOptions(false);
            } else {
                console.error('기본 마네킹 설정 실패:', response.status);
            }
        } catch (error) {
            console.error('기본 마네킹 설정 오류:', error);
        }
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
                        <div style={{ position: 'relative' }}>
                            {imageLoading ? (
                                <div style={{
                                    width: '32px',
                                    height: '32px',
                                    borderRadius: '50%',
                                    backgroundColor: '#f3f4f6',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '10px',
                                    color: '#6b7280'
                                }}>
                                    ⏳
                                </div>
                            ) : (
                                <img
                                    key={`profile-${forceUpdate}`}
                                    src={displayImage}
                                    alt="프로필"
                                    style={{
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '50%',
                                        objectFit: 'cover'
                                    }}
                                    onError={(e) => {
                                        console.log('이미지 로드 에러, 기본 이미지로 교체');
                                        (e.target as HTMLImageElement).src = per1;
                                    }}
                                />
                            )}
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleImageUpload}
                                style={{ display: 'none' }}
                                id="imageUpload"
                            />
                            <button
                                onClick={() => setShowImageOptions(!showImageOptions)}
                                style={{
                                    position: 'absolute',
                                    bottom: '-2px',
                                    right: '-2px',
                                    width: '16px',
                                    height: '16px',
                                    backgroundColor: '#2563eb',
                                    border: '1px solid white',
                                    borderRadius: '50%',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '8px',
                                    color: 'white'
                                }}
                            >
                                +
                            </button>
                            {showImageOptions && (
                                <div style={{
                                    position: 'absolute',
                                    top: '40px',
                                    left: '0',
                                    backgroundColor: 'white',
                                    border: '1px solid #e5e7eb',
                                    borderRadius: '8px',
                                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                                    padding: '8px',
                                    minWidth: '140px',
                                    zIndex: 1000
                                }}>
                                    <button
                                        onClick={() => document.getElementById('imageUpload')?.click()}
                                        style={{
                                            width: '100%',
                                            padding: '8px 12px',
                                            backgroundColor: 'transparent',
                                            border: 'none',
                                            borderRadius: '4px',
                                            cursor: 'pointer',
                                            fontSize: '12px',
                                            textAlign: 'left',
                                            color: '#374151'
                                        }}
                                        onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f3f4f6'}
                                        onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                                    >
                                        내 사진 업로드
                                    </button>
                                    <button
                                        onClick={() => setShowMannequinModal(true)}
                                        style={{
                                            width: '100%',
                                            padding: '8px 12px',
                                            backgroundColor: 'transparent',
                                            border: 'none',
                                            borderRadius: '4px',
                                            cursor: 'pointer',
                                            fontSize: '12px',
                                            textAlign: 'left',
                                            color: '#374151'
                                        }}
                                        onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#f3f4f6'}
                                        onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'transparent'}
                                    >
                                        마네킹 선택
                                    </button>
                                </div>
                            )}
                        </div>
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
                            }}>안녕하세요, {user?.nickName || '사용자'}님</p>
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
                    onClick={() => {
                        setIsMenuOpen(false);
                        setShowImageOptions(false);
                    }}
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
                                    margin: 0,
                                    color: '#111827'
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
                                        cursor: 'pointer',
                                        color: '#374151',
                                        fontSize: '16px'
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
                                {imageLoading ? (
                                    <div style={{
                                        width: '40px',
                                        height: '40px',
                                        borderRadius: '50%',
                                        backgroundColor: '#f3f4f6',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '12px',
                                        color: '#6b7280'
                                    }}>
                                        ⏳
                                    </div>
                                ) : (
                                    <img
                                        key={`menu-${forceUpdate}`}
                                        src={displayImage}
                                        alt="프로필"
                                        style={{
                                            width: '40px',
                                            height: '40px',
                                            borderRadius: '50%',
                                            objectFit: 'cover'
                                        }}
                                        onError={(e) => {
                                            console.log('메뉴 이미지 로드 에러, 기본 이미지로 교체');
                                            (e.target as HTMLImageElement).src = per1;
                                        }}
                                    />
                                )}
                                <div>
                                    <p style={{
                                        fontWeight: '600',
                                        margin: 0,
                                        fontSize: '14px',
                                        color: '#111827'
                                    }}>{user?.nickName || '사용자'}</p>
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
                                        fontSize: '14px',
                                        color: '#374151'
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
                                        fontSize: '14px',
                                        color: '#374151'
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
                                        fontSize: '14px',
                                        color: '#374151'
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

            {/* === 마네킹 선택 모달 === */}
            {showMannequinModal && (
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: 'rgba(0, 0, 0, 0.5)',
                        zIndex: 1000,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                    }}
                    onClick={() => setShowMannequinModal(false)}
                >
                    <div
                        style={{
                            backgroundColor: 'white',
                            borderRadius: '16px',
                            padding: '24px',
                            maxWidth: '600px',
                            width: '90%',
                            maxHeight: '80vh',
                            overflow: 'auto',
                            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '24px'
                        }}>
                            <h2 style={{
                                fontSize: '20px',
                                fontWeight: 'bold',
                                margin: 0,
                                color: '#1f2937'
                            }}>마네킹 선택</h2>
                            <button
                                onClick={() => setShowMannequinModal(false)}
                                style={{
                                    width: '32px',
                                    height: '32px',
                                    backgroundColor: '#f3f4f6',
                                    border: 'none',
                                    borderRadius: '8px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    fontSize: '16px',
                                    color: '#6b7280'
                                }}
                            >
                                ✕
                            </button>
                        </div>

                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                            gap: '16px'
                        }}>
                            {mannequins.map((mannequin) => (
                                <div
                                    key={mannequin.id}
                                    onClick={() => handleSelectMannequin(mannequin.image, mannequin.name)}
                                    style={{
                                        border: '2px solid #e5e7eb',
                                        borderRadius: '12px',
                                        padding: '12px',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                        backgroundColor: '#fafafa'
                                    }}
                                    onMouseOver={(e) => {
                                        e.currentTarget.style.borderColor = '#2563eb';
                                        e.currentTarget.style.backgroundColor = '#f0f9ff';
                                    }}
                                    onMouseOut={(e) => {
                                        e.currentTarget.style.borderColor = '#e5e7eb';
                                        e.currentTarget.style.backgroundColor = '#fafafa';
                                    }}
                                >
                                    <div style={{
                                        width: '100%',
                                        height: '200px',
                                        borderRadius: '8px',
                                        overflow: 'hidden',
                                        marginBottom: '8px',
                                        backgroundColor: '#f3f4f6'
                                    }}>
                                        <img
                                            src={mannequin.image}
                                            alt={mannequin.name}
                                            style={{
                                                width: '100%',
                                                height: '100%',
                                                objectFit: 'cover'
                                            }}
                                        />
                                    </div>
                                    <p style={{
                                        fontSize: '14px',
                                        fontWeight: '500',
                                        color: '#374151',
                                        textAlign: 'center',
                                        margin: 0
                                    }}>
                                        {mannequin.name}
                                    </p>
                                    <p style={{
                                        fontSize: '12px',
                                        color: '#6b7280',
                                        textAlign: 'center',
                                        margin: '4px 0 0 0'
                                    }}>
                                        {mannequin.gender === 'female' ? '👩 여성' : '👨 남성'}
                                    </p>
                                </div>
                            ))}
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
                        }}>{user?.nickName || '사용자'}님의 옷장</h3>

                        <div
                            style={{
                                position: 'relative',
                                borderRadius: '12px',
                                backgroundColor: 'white',
                                padding: '20px',
                                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                                overflow: 'hidden'  // 넘치는 카드들 숨김
                            }}
                        >
                            {/* 커스텀 이전 버튼 */}
                            <button
                                onClick={() => swiperRef.current?.slidePrev()}
                                className="absolute left-2 top-1/2 transform -translate-y-1/2 z-10 bg-white shadow-lg hover:shadow-xl rounded-full p-3 border border-gray-200 hover:border-blue-500 transition-all duration-200"
                                style={{
                                    width: '48px',
                                    height: '48px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}
                            >
                                <svg className="w-6 h-6 text-gray-600 hover:text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>

                            {/* 커스텀 다음 버튼 */}
                            <button
                                onClick={() => swiperRef.current?.slideNext()}
                                className="absolute right-2 top-1/2 transform -translate-y-1/2 z-10 bg-white shadow-lg hover:shadow-xl rounded-full p-3 border border-gray-200 hover:border-blue-500 transition-all duration-200"
                                style={{
                                    width: '48px',
                                    height: '48px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center'
                                }}
                            >
                                <svg className="w-6 h-6 text-gray-600 hover:text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>

                            <Swiper
                                onSwiper={(swiper) => {
                                    swiperRef.current = swiper;
                                }}
                                effect={'coverflow'}
                                grabCursor={true}
                                centeredSlides={true}
                                slidesPerView={3}
                                loop={true}
                                coverflowEffect={{
                                    rotate: 0,
                                    stretch: -60,
                                    depth: 300,
                                    modifier: 1,
                                    slideShadows: true,
                                }}
                                pagination={{
                                    clickable: true,
                                }}
                                navigation={false}
                                modules={[EffectCoverflow, Pagination]}
                                className="style-swiper"
                                style={{
                                    padding: '20px 0 40px 0',
                                    width: '100%'
                                }}
                            >
                                {recommendedSets.map((set) => (
                                    <SwiperSlide key={`style-${set.id}`}>
                                        <div
                                            style={{
                                                width: '100%',
                                                backgroundColor: '#ffffff',
                                                borderRadius: '12px',
                                                padding: '16px',
                                                border: selectedSet?.id === set.id ? '2px solid #2563eb' : '2px solid #e2e8f0',
                                                transition: 'all 0.3s',
                                                cursor: 'pointer',
                                                boxShadow: selectedSet?.id === set.id ? '0 8px 24px rgba(37, 99, 235, 0.15)' : '0 2px 8px rgba(0, 0, 0, 0.05)',
                                                height: '100%',
                                                minHeight: '280px'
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
                                                        border: '1px solid #e2e8f0',
                                                        backgroundColor: '#f3f4f6',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center'
                                                    }}>
                                                        <span style={{ fontSize: '12px', color: '#9ca3af' }}>상의 이미지</span>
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
                                                        border: '1px solid #e2e8f0',
                                                        backgroundColor: '#f3f4f6',
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        justifyContent: 'center'
                                                    }}>
                                                        <span style={{ fontSize: '12px', color: '#9ca3af' }}>하의 이미지</span>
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
                                        >
                                            {selectedSet?.id === set.id ? '✓ 선택됨' : '가상 피팅 해보기'}
                                        </button>
                                    </div>
                                </SwiperSlide>
                                ))}
                            </Swiper>
                        </div>
                    </div>

                    <h2 style={{
                        fontSize: '24px',
                        fontWeight: 'bold',
                        color: '#1e293b',
                        marginBottom: '32px'
                    }}>{user?.nickName || '사용자'}님의 피팅룸</h2>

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
                        {imageLoading ? (
                            <div style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                height: '100%',
                                backgroundColor: '#f3f4f6',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '24px',
                                color: '#6b7280'
                            }}>
                                ⏳ 이미지 로딩 중...
                            </div>
                        ) : (
                            <img
                                key={`bg-${forceUpdate}`}
                                src={displayImage}
                                alt="배경"
                                style={{
                                    position: 'absolute',
                                    top: 0,
                                    left: 0,
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    filter: 'brightness(0.8)'
                                }}
                                onError={(e) => {
                                    console.log('배경 이미지 로드 에러, 기본 이미지로 교체');
                                    (e.target as HTMLImageElement).src = per1;
                                }}
                            />
                        )}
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
                            {user?.nickName || '사용자'}님의 스타일
                        </div>

                        {/* 이미지 업로드 버튼 */}
                        <div style={{
                            position: 'absolute',
                            top: '20px',
                            right: '20px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px'
                        }}>
                            <button
                                onClick={() => document.getElementById('imageUpload')?.click()}
                                style={{
                                    backgroundColor: 'rgba(37, 99, 235, 0.9)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '12px',
                                    padding: '8px 12px',
                                    fontSize: '12px',
                                    fontWeight: '500',
                                    cursor: 'pointer',
                                    backdropFilter: 'blur(10px)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    transition: 'all 0.2s'
                                }}
                                onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = 'rgba(37, 99, 235, 1)'}
                                onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'rgba(37, 99, 235, 0.9)'}
                            >
                                내 사진
                            </button>
                            <button
                                onClick={() => setShowMannequinModal(true)}
                                style={{
                                    backgroundColor: 'rgba(75, 85, 99, 0.9)',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '12px',
                                    padding: '8px 12px',
                                    fontSize: '12px',
                                    fontWeight: '500',
                                    cursor: 'pointer',
                                    backdropFilter: 'blur(10px)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    transition: 'all 0.2s'
                                }}
                                onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = 'rgba(75, 85, 99, 1)'}
                                onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'rgba(75, 85, 99, 0.9)'}
                            >
                                마네킹
                            </button>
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

            {/* Swiper 커스텀 스타일 */}
            <style>{`
                .style-swiper {
                    width: 100%;
                    height: auto;
                    overflow: visible;
                }
                .style-swiper .swiper-wrapper {
                    display: flex;
                    align-items: stretch;
                }
                .style-swiper .swiper-slide {
                    height: auto;
                    width: 220px;
                    flex-shrink: 0;
                }
                .style-swiper .swiper-pagination-bullet {
                    background: #2563eb;
                    opacity: 0.5;
                }
                .style-swiper .swiper-pagination-bullet-active {
                    background: #1d4ed8;
                    opacity: 1;
                }
                .style-swiper .swiper-pagination {
                    bottom: 10px;
                }
                /* Coverflow 효과 강화 */
                .style-swiper .swiper-slide-shadow-left,
                .style-swiper .swiper-slide-shadow-right {
                    background: linear-gradient(to right, rgba(0,0,0,0.2), transparent);
                }
                .style-swiper .swiper-slide-shadow-left {
                    background: linear-gradient(to left, rgba(0,0,0,0.2), transparent);
                }
                .style-swiper .swiper-slide-shadow-right {
                    background: linear-gradient(to right, rgba(0,0,0,0.2), transparent);
                }
                /* 3D 변형 허용 */
                .style-swiper .swiper-slide {
                    transform-style: preserve-3d;
                }
            `}</style>
        </div>
    )
}

export default MainPage;