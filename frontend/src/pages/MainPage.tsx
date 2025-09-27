import { useNavigate } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import StyleCategorySelector from '../components/StyleCategorySelector';
import Header from '../components/layout/Header';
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
import maleMannequin from '../assets/mannequins/male/man_mannequin.png';
import femaleMannequin from '../assets/mannequins/female/woman_mannequin.png';

interface StylePreferenceStatus {
  hasStylePreferences: boolean;
}

interface UserClosetItem {
  userClosetId: number;
  itemName: string;
  brand: string;
  color: string;
  size: string;
  material: string;
  itemImageUrl: string;
  tryOnImageUrl?: string;
  notes: string;
  isFavorite: boolean;
  setId?: string;
  setName?: string;
  closetCategory: Array<{
    category_id: number;
    categoryName: string;
    displayName: string;
  }>;
  user: {
    userId: number;
    email: string;
    nickName: string;
  };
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
  id: string | number;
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
    const [userClosetItems, setUserClosetItems] = useState<UserClosetItem[]>([]);
    const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
    const [categories, setCategories] = useState<Array<{category_id: number, categoryName: string, displayName: string}>>([]);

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
    const [selectedSets, setSelectedSets] = useState<RecommendedSet[]>([]);
    const [showImageOptions, setShowImageOptions] = useState(false);
    const [showMannequinModal, setShowMannequinModal] = useState(false);
    const [imageLoading, setImageLoading] = useState(false);
    const swiperRef = useRef<SwiperType | null>(null);
    const fittingSwiperRef = useRef<SwiperType | null>(null);

    const BASE_URL = import.meta.env.VITE_API_BASE_URL;
    const accessToken = localStorage.getItem("accessToken");

    // 마네킹 데이터
    const mannequins = [
        {
            id: 1,
            name: '여성 마네킹',
            image: femaleMannequin,
            gender: 'female'
        },
        {
            id: 2,
            name: '남성 마네킹',
            image: maleMannequin,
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
            fetchUserClosetItems();
            fetchCategories();
        };

        initializeAuth();
    }, [accessToken, user, initializeFromToken]);

    // userClosetItems가 변경될 때마다 추천 세트 업데이트
    useEffect(() => {
        if (userClosetItems.length >= 0) { // >= 0으로 변경하여 빈 배열도 처리
            console.log('👆 userClosetItems 변경됨, fetchRecommendedSets 호출');
            fetchRecommendedSets();
        }
    }, [userClosetItems]);

    // 페이지가 다시 포커스될 때 데이터 새로고침
    useEffect(() => {
        const handleFocus = () => {
            console.log('🔄 페이지 포커스, 옷장 데이터 새로고침');
            fetchUserClosetItems();
        };

        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, []);

    // 사용자 옷장 아이템 조회
    const fetchUserClosetItems = async (categoryId?: number) => {
        if (!accessToken) return;

        try {
            const url = categoryId
                ? `${BASE_URL}/api/closets/items?categoryId=${categoryId}`
                : `${BASE_URL}/api/closets/items`;

            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${accessToken}`,
                },
            });

            if (response.ok) {
                const items = await response.json();
                setUserClosetItems(items);
                console.log('사용자 옷장 아이템 조회 성공:', items);
                // 옷장 아이템이 로드된 후 추천 세트는 useEffect에서 자동으로 업데이트됨
            } else {
                console.error('사용자 옷장 아이템 조회 실패:', response.status, response.statusText);
                setUserClosetItems([]);
            }
        } catch (error) {
            console.error('사용자 옷장 아이템 조회 중 오류:', error);
            setUserClosetItems([]);
        }
    };

    // 카테고리 목록 조회
    const fetchCategories = async () => {
        try {
            const response = await fetch(`${BASE_URL}/api/categories`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
                },
            });

            if (response.ok) {
                const categoryData = await response.json();
                setCategories(categoryData);
                console.log('카테고리 조회 성공:', categoryData);
            } else {
                console.error('카테고리 조회 실패:', response.status, response.statusText);
            }
        } catch (error) {
            console.error('카테고리 조회 중 오류:', error);
        }
    };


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

    // 입어본 사진이 있는 옷장 아이템들을 RecommendedSet으로 변환
    const convertClosetItemsToRecommendedSets = (items: UserClosetItem[]): RecommendedSet[] => {
        console.log('🔄 convertClosetItemsToRecommendedSets 실행');
        console.log('전체 아이템:', items);

        const itemsWithTryOn = items.filter(item => item.tryOnImageUrl);
        console.log('입어본 사진이 있는 아이템들:', itemsWithTryOn);

        // 디버깅용: 모든 아이템의 tryOnImageUrl 상태 확인
        if (items.length > 0) {
            console.log('첫 번째 아이템 구조:', JSON.stringify(items[0], null, 2));

            // 최근 4개 아이템의 tryOnImageUrl 상태 확인
            const recentItems = items.slice(-4);
            console.log('최근 4개 아이템의 tryOnImageUrl 상태:');
            recentItems.forEach((item, index) => {
                console.log(`${index + 1}. ${item.itemName} | setId: ${item.setId} | tryOnImageUrl: ${item.tryOnImageUrl ? '있음' : '없음'}`);
            });
        }

        const recommendedSets: RecommendedSet[] = [];

        // setId가 있는 경우 세트별로 그룹핑
        const setsMap = new Map<string, UserClosetItem[]>();
        const individualItems: UserClosetItem[] = [];

        itemsWithTryOn.forEach(item => {
            if (item.setId) {
                if (!setsMap.has(item.setId)) {
                    setsMap.set(item.setId, []);
                }
                setsMap.get(item.setId)!.push(item);
            } else {
                individualItems.push(item);
            }
        });

        // 세트별로 RecommendedSet 생성
        setsMap.forEach((setItems, setId) => {
            // 카테고리가 비어있는 경우 notes나 itemName으로 판단
            const topItem = setItems.find(item => {
                // 1차: closetCategory로 판단
                if (item.closetCategory && item.closetCategory.length > 0) {
                    return item.closetCategory.some(cat => cat.categoryName === '상의');
                }
                // 2차: notes에서 "상의" 키워드 찾기
                if (item.notes && item.notes.includes('상의')) {
                    return true;
                }
                // 3차: itemName에서 "top", "shirt" 등 키워드 찾기
                if (item.itemName && (item.itemName.includes('top') || item.itemName.includes('shirt'))) {
                    return true;
                }
                return false;
            });

            const bottomItem = setItems.find(item => {
                // 1차: closetCategory로 판단
                if (item.closetCategory && item.closetCategory.length > 0) {
                    return item.closetCategory.some(cat => cat.categoryName === '하의' || cat.categoryName === '스커트');
                }
                // 2차: notes에서 "하의" 키워드 찾기
                if (item.notes && item.notes.includes('하의')) {
                    return true;
                }
                // 3차: itemName에서 "bottom", "pants" 등 키워드 찾기
                if (item.itemName && (item.itemName.includes('bottom') || item.itemName.includes('pants'))) {
                    return true;
                }
                return false;
            });

            if (topItem && bottomItem) {
                console.log(`하의 아이템 확인: ${bottomItem.itemName}`);
                console.log(`하의 이미지 URL: ${bottomItem.itemImageUrl}`);

                recommendedSets.push({
                    id: setId,
                    setName: topItem.setName || `${topItem.itemName} × ${bottomItem.itemName}`,
                    top: {
                        id: topItem.userClosetId,
                        name: topItem.itemName,
                        imageUrl: topItem.itemImageUrl || top1,
                        category: 'top',
                    },
                    bottom: {
                        id: bottomItem.userClosetId,
                        name: bottomItem.itemName,
                        imageUrl: bottomItem.itemImageUrl || bot1,
                        category: 'bottom',
                    },
                    style: topItem.brand === 'AI 추천' ? 'AI STYLE' : 'MY STYLE',
                    fittedImageUrl: topItem.tryOnImageUrl!,
                });
            } else if (topItem) {
                // 상의만 있는 세트
                recommendedSets.push({
                    id: setId,
                    setName: topItem.setName || `${topItem.itemName} 스타일`,
                    top: {
                        id: topItem.userClosetId,
                        name: topItem.itemName,
                        imageUrl: topItem.itemImageUrl || top1,
                        category: 'top',
                    },
                    bottom: {
                        id: 0,
                        name: '자유 매칭',
                        imageUrl: bot1,
                        category: 'bottom',
                    },
                    style: topItem.brand === 'AI 추천' ? 'AI STYLE' : 'MY STYLE',
                    fittedImageUrl: topItem.tryOnImageUrl!,
                });
            } else if (bottomItem) {
                // 하의만 있는 세트
                recommendedSets.push({
                    id: setId,
                    setName: bottomItem.setName || `${bottomItem.itemName} 스타일`,
                    top: {
                        id: 0,
                        name: '자유 매칭',
                        imageUrl: top1,
                        category: 'top',
                    },
                    bottom: {
                        id: bottomItem.userClosetId,
                        name: bottomItem.itemName,
                        imageUrl: bottomItem.itemImageUrl || bot1,
                        category: 'bottom',
                    },
                    style: bottomItem.brand === 'AI 추천' ? 'AI STYLE' : 'MY STYLE',
                    fittedImageUrl: bottomItem.tryOnImageUrl!,
                });
            }
        });

        // 개별 아이템들도 처리 (기존 로직)
        const tops = individualItems.filter(item => {
            // 1차: closetCategory로 판단
            if (item.closetCategory && item.closetCategory.length > 0) {
                return item.closetCategory.some(cat => cat.categoryName === '상의');
            }
            // 2차: notes에서 "상의" 키워드 찾기
            if (item.notes && item.notes.includes('상의')) {
                return true;
            }
            // 3차: itemName에서 "top", "shirt" 등 키워드 찾기
            if (item.itemName && (item.itemName.includes('top') || item.itemName.includes('shirt'))) {
                return true;
            }
            return false;
        });

        const bottoms = individualItems.filter(item => {
            // 1차: closetCategory로 판단
            if (item.closetCategory && item.closetCategory.length > 0) {
                return item.closetCategory.some(cat => cat.categoryName === '하의' || cat.categoryName === '스커트');
            }
            // 2차: notes에서 "하의" 키워드 찾기
            if (item.notes && item.notes.includes('하의')) {
                return true;
            }
            // 3차: itemName에서 "bottom", "pants" 등 키워드 찾기
            if (item.itemName && (item.itemName.includes('bottom') || item.itemName.includes('pants'))) {
                return true;
            }
            return false;
        });

        // 상의와 하의를 페어링하여 세트 생성
        const maxPairs = Math.min(tops.length, bottoms.length);
        for (let i = 0; i < maxPairs; i++) {
            const top = tops[i];
            const bottom = bottoms[i];

            recommendedSets.push({
                id: `individual_${top.userClosetId}_${bottom.userClosetId}`,
                setName: `${top.itemName} × ${bottom.itemName}`,
                top: {
                    id: top.userClosetId,
                    name: top.itemName,
                    imageUrl: top.itemImageUrl || top1,
                    category: 'top',
                },
                bottom: {
                    id: bottom.userClosetId,
                    name: bottom.itemName,
                    imageUrl: bottom.itemImageUrl || bot1,
                    category: 'bottom',
                },
                style: top.brand === 'AI 추천' ? 'AI STYLE' : 'MY STYLE',
                fittedImageUrl: top.tryOnImageUrl || bottom.tryOnImageUrl!,
            });
        }

        return recommendedSets;
    };

    const fetchRecommendedSets = async () => {
        // 입어본 사진이 있는 옷장 아이템들로 추천 세트 생성
        const setsFromCloset = convertClosetItemsToRecommendedSets(userClosetItems);

        console.log('🔍 fetchRecommendedSets 실행');
        console.log('userClosetItems 개수:', userClosetItems.length);
        console.log('입어본 사진이 있는 아이템:', userClosetItems.filter(item => item.tryOnImageUrl).length);
        console.log('생성된 추천 세트:', setsFromCloset);

        // 생성된 세트의 상세 정보 로그 및 이미지 접근 테스트
        setsFromCloset.forEach(async (set, index) => {
            console.log(`=== 세트 ${index + 1}: ${set.setName} ===`);
            console.log('상의 이미지:', set.top.imageUrl);
            console.log('하의 이미지:', set.bottom.imageUrl);
            console.log('입어본 사진:', set.fittedImageUrl);

            // S3 이미지 접근 테스트
            try {
                const testResponse = await fetch(set.top.imageUrl, { method: 'HEAD' });
                console.log(`상의 이미지 접근 테스트 (${set.top.imageUrl}):`, testResponse.status);
            } catch (error) {
                console.error(`상의 이미지 접근 실패:`, error);
            }

            try {
                const testResponse = await fetch(set.bottom.imageUrl, { method: 'HEAD' });
                console.log(`하의 이미지 접근 테스트 (${set.bottom.imageUrl}):`, testResponse.status);
            } catch (error) {
                console.error(`하의 이미지 접근 실패:`, error);
            }
        });

        // 항상 실제 옷장 아이템만 표시
        console.log('✅ 실제 옷장 아이템으로 추천 세트 설정');
        setRecommendedSets(setsFromCloset);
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

        event.target.value = ''; // 입력 초기화
        setImageLoading(true);

        try {
            const formData = new FormData();
            formData.append('file', file);

            // 1. 업로드 요청
            const uploadResponse = await fetch(`${BASE_URL}/api/images/model-image`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${accessToken}` },
            body: formData,
            });

            if (!uploadResponse.ok) {
            console.error('업로드 실패', await uploadResponse.text());
            return;
            }

            // 2. 업로드 끝나면 바로 유저 정보 다시 요청
            const meResponse = await fetch(`${BASE_URL}/api/users/me`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${accessToken}`,
            },
            });

            if (meResponse.ok) {
            const latestUser = await meResponse.json();

            // Zustand & localStorage 업데이트
            updateUserModelImage(latestUser.modelImg);

            localStorage.setItem('user', JSON.stringify(latestUser));

            console.log('최신 유저 정보 갱신 완료:', latestUser);
            } else {
            console.error('유저 정보 갱신 실패', meResponse.status);
            }
        } catch (error) {
            console.error('이미지 업로드 중 오류:', error);
        } finally {
            setImageLoading(false);
            setShowImageOptions(false);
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
        <div style={{ minHeight: '100vh', backgroundColor: '#023534', fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}>
            {/* Header Component */}
            <Header 
                onMenuToggle={() => setIsMenuOpen(!isMenuOpen)}
                isMenuOpen={isMenuOpen}
            />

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

                                <button
                                    onClick={() => { navigate('/community'); setIsMenuOpen(false); }}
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
                                    👥 커뮤니티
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
                padding: '120px 24px 32px 24px' // 상단 패딩 120px 추가
            }}>

                    {/* === 추천 스타일 스와이프 영역 === */}
                    <div style={{
                        marginBottom: '40px'
                    }}>
                        <h3 style={{
                            fontSize: '18px',
                            fontWeight: '600',
                            color: '#fffbeb',
                            marginBottom: '20px',
                            textAlign: 'center'
                        }}>{user?.nickName || '사용자'}'s Fitting Room</h3>

                        <div
                            style={{
                                position: 'relative',
                                borderRadius: '12px',
                                border: '2px solid #fffbeb',
                                backgroundColor: '#023534',  // amber-50 색상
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
                                slidesPerView={2}
                                loop={recommendedSets.length > 1}
                                coverflowEffect={{
                                    rotate: 50,
                                    stretch: -60,
                                    depth: 300,
                                    modifier: 1,
                                    slideShadows: false,  // 그림자 비활성화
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
                                {recommendedSets.length === 0 ? (
                                    // 옷장이 비어있을 때 + 버튼 슬라이드
                                    <SwiperSlide key="add-clothes">
                                        <div
                                            style={{
                                                width: '100%',
                                                backgroundColor: '#023534',
                                                borderRadius: '12px',
                                                padding: '16px',
                                                border: '2px dashed #fffbeb',
                                                transition: 'all 0.3s',
                                                cursor: 'pointer',
                                                boxShadow: '16px 16px 16px rgba(0, 0, 0, 0.1)',
                                                height: '100%',
                                                minHeight: '380px',
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                textAlign: 'center'
                                            }}
                                            onClick={() => navigate('/chat')}
                                            onMouseOver={(e) => {
                                                e.currentTarget.style.backgroundColor = '#1a5f5f';
                                                e.currentTarget.style.borderColor = '#fbbf24';
                                                e.currentTarget.style.transform = 'scale(1.02)';
                                            }}
                                            onMouseOut={(e) => {
                                                e.currentTarget.style.backgroundColor = '#023534';
                                                e.currentTarget.style.borderColor = '#fffbeb';
                                                e.currentTarget.style.transform = 'scale(1)';
                                            }}
                                        >
                                            <div style={{
                                                width: '80px',
                                                height: '80px',
                                                backgroundColor: '#fffbeb',
                                                borderRadius: '50%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                marginBottom: '20px',
                                                fontSize: '40px',
                                                color: '#023534',
                                                fontWeight: 'bold',
                                                boxShadow: '0 4px 12px rgba(255, 251, 235, 0.3)'
                                            }}>
                                                +
                                            </div>
                                            <h4 style={{
                                                fontSize: '16px',
                                                fontWeight: '600',
                                                color: '#fffbeb',
                                                margin: '0 0 8px 0'
                                            }}>새로운 스타일 추가</h4>
                                            <p style={{
                                                fontSize: '14px',
                                                color: '#fffbeb',
                                                opacity: '0.7',
                                                margin: 0,
                                                lineHeight: '1.5'
                                            }}>
                                                AI와 대화하며<br />
                                                옷장을 채워보세요
                                            </p>
                                        </div>
                                    </SwiperSlide>
                                ) : (
                                    recommendedSets.map((set) => (
                                    <SwiperSlide key={`style-${set.id} `}>
                                        <div
                                        style={{
                                                width: '100%',
                                            backgroundColor: '#023534',
                                            borderRadius: '12px',
                                            padding: '16px',
                                            border: selectedSets.some(s => s.id === set.id) ? '2px solid #023534' : '2px solid #fffbeb',
                                            transition: 'all 0.3s',
                                            cursor: 'pointer',
                                                boxShadow: '16px 16px 16px rgba(0, 0, 0, 0.1)',
                                                height: '100%',
                                                minHeight: '380px'
                                        }}
                                        onClick={() => {
                                            const isAlreadySelected = selectedSets.some(s => s.id === set.id);
                                            if (isAlreadySelected) {
                                                // 이미 선택된 경우 제거
                                                setSelectedSets(prev => prev.filter(s => s.id !== set.id));
                                            } else {
                                                // 새로 선택하는 경우 추가
                                                setSelectedSets(prev => [...prev, set]);
                                            }
                                        }}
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
                                                color: '#fffbeb',
                                                margin: 0
                                            }}>{set.setName}</h4>
                                            <span style={{
                                                fontSize: '11px',
                                                backgroundColor: '#023534',
                                                color: 'white',
                                                padding: '4px 8px',
                                                borderRadius: '12px',
                                                border: '2px solid #fffbeb',
                                                fontWeight: '500'
                                            }}>{set.style}</span>
                                        </div>

                                        {/* 상의/하의 이미지 - 좌우 배치 */}
                                        <div style={{
                                            display: 'flex',
                                            gap: '12px',
                                            marginBottom: '16px'
                                        }}>
                                            {/* 상의 */}
                                            <div
                                                style={{
                                                    flex: 1,
                                                    textAlign: 'center',
                                                    cursor: 'pointer'
                                                }}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    // 상의 아이템의 입어본 사진을 피팅룸에 표시
                                                    const topImageSet = {
                                                        ...set,
                                                        id: `top_${set.id}`,
                                                        setName: `${set.top.name} (상의)`,
                                                        fittedImageUrl: set.fittedImageUrl
                                                    };
                                                    setSelectedSets([topImageSet]);
                                                }}
                                            >
                                                <div style={{
                                                    width: '100%',
                                                    height: '180px',
                                                    borderRadius: '8px',
                                                    overflow: 'hidden',
                                                    border: '2px solid #fffbeb',
                                                    backgroundColor: '#dcdcdc',
                                                    position: 'relative'
                                                }}>
                                                    <img
                                                        src={set.top.imageUrl}
                                                        alt="상의 이미지"
                                                        crossOrigin="anonymous"
                                                        style={{
                                                            width: '100%',
                                                            height: '100%',
                                                            objectFit: 'cover'
                                                        }}
                                                        onLoad={() => {
                                                            console.log('상의 이미지 로드 성공:', set.top.imageUrl);
                                                        }}
                                                        onError={(e) => {
                                                            console.error('상의 이미지 로드 실패:', set.top.imageUrl);
                                                            console.error('에러 상세:', e);
                                                            // 에러 표시 div로 교체
                                                            const errorDiv = document.createElement('div');
                                                            errorDiv.style.width = '100%';
                                                            errorDiv.style.height = '100%';
                                                            errorDiv.style.backgroundColor = '#f8f9fa';
                                                            errorDiv.style.border = '2px dashed #dee2e6';
                                                            errorDiv.style.display = 'flex';
                                                            errorDiv.style.alignItems = 'center';
                                                            errorDiv.style.justifyContent = 'center';
                                                            errorDiv.style.color = '#6c757d';
                                                            errorDiv.style.fontSize = '12px';
                                                            errorDiv.textContent = '이미지 로드 실패';

                                                            const parent = (e.target as HTMLImageElement).parentNode;
                                                            if (parent) {
                                                                parent.replaceChild(errorDiv, e.target as HTMLImageElement);
                                                            }
                                                        }}
                                                    />
                                                    <div style={{
                                                        position: 'absolute',
                                                        top: '4px',
                                                        left: '4px',
                                                        backgroundColor: 'rgba(2, 53, 52, 0.8)',
                                                        color: '#fffbeb',
                                                        padding: '2px 6px',
                                                        borderRadius: '4px',
                                                        fontSize: '10px',
                                                        fontWeight: '600'
                                                    }}>
                                                        상의
                                                    </div>
                                                </div>
                                            </div>

                                            {/* 하의 */}
                                            <div
                                                style={{
                                                    flex: 1,
                                                    textAlign: 'center',
                                                    cursor: 'pointer'
                                                }}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    // 하의 아이템의 입어본 사진을 피팅룸에 표시
                                                    const bottomImageSet = {
                                                        ...set,
                                                        id: `bottom_${set.id}`,
                                                        setName: `${set.bottom.name} (하의)`,
                                                        fittedImageUrl: set.fittedImageUrl
                                                    };
                                                    setSelectedSets([bottomImageSet]);
                                                }}
                                            >
                                                <div style={{
                                                    width: '100%',
                                                    height: '180px',
                                                    borderRadius: '8px',
                                                    overflow: 'hidden',
                                                    border: '2px solid #fffbeb',
                                                    backgroundColor: '#023534',
                                                    position: 'relative'
                                                }}>
                                                    <img
                                                        src={set.bottom.imageUrl}
                                                        alt="하의 이미지"
                                                        crossOrigin="anonymous"
                                                        style={{
                                                            width: '100%',
                                                            height: '100%',
                                                            objectFit: 'cover'
                                                        }}
                                                        onLoad={() => {
                                                            console.log('하의 이미지 로드 성공:', set.bottom.imageUrl);
                                                        }}
                                                        onError={(e) => {
                                                            console.error('하의 이미지 로드 실패:', set.bottom.imageUrl);
                                                            console.error('에러 상세:', e);
                                                            // 에러 표시 div로 교체
                                                            const errorDiv = document.createElement('div');
                                                            errorDiv.style.width = '100%';
                                                            errorDiv.style.height = '100%';
                                                            errorDiv.style.backgroundColor = '#f8f9fa';
                                                            errorDiv.style.border = '2px dashed #dee2e6';
                                                            errorDiv.style.display = 'flex';
                                                            errorDiv.style.alignItems = 'center';
                                                            errorDiv.style.justifyContent = 'center';
                                                            errorDiv.style.color = '#6c757d';
                                                            errorDiv.style.fontSize = '12px';
                                                            errorDiv.textContent = '이미지 로드 실패';

                                                            const parent = (e.target as HTMLImageElement).parentNode;
                                                            if (parent) {
                                                                parent.replaceChild(errorDiv, e.target as HTMLImageElement);
                                                            }
                                                        }}
                                                    />
                                                    <div style={{
                                                        position: 'absolute',
                                                        top: '4px',
                                                        left: '4px',
                                                        backgroundColor: 'rgba(255, 251, 235, 0.9)',
                                                        color: '#023534',
                                                        padding: '2px 6px',
                                                        borderRadius: '4px',
                                                        fontSize: '10px',
                                                        fontWeight: '600'
                                                    }}>
                                                        하의
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* 선택 버튼 */}
                                       
                                    </div>
                                </SwiperSlide>
                                    ))
                                )}
                            </Swiper>
                        </div>
                    </div>

                    <h2 style={{
                        fontSize: '24px',
                        fontWeight: 'bold',
                        color: '#1e293b',
                        marginBottom: '32px'
                    }}>{user?.nickName || '사용자'}님의 피팅룸</h2>

                    {/* 가상 피팅 영역 - 좌우 분할 레이아웃 */}
                    <div style={{
                        display: 'flex',
                        gap: '24px',
                        justifyContent: 'center',
                        alignItems: 'flex-start',
                        width: '100%',
                        maxWidth: '1200px',
                        margin: '0 auto'
                    }}>
                        {/* 왼쪽 - 가상 피팅 영역 */}
                        <div style={{
                            position: 'relative',
                            width: '368px',
                            height: '650px',
                            backgroundColor: '#ffffff',
                        borderRadius: '16px',
                        overflow: 'hidden',
                            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                            zIndex: 20,
                            flexShrink: 0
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
                                    top: '50%',
                                    left: '50%',
                                    transform: 'translate(-50%, -50%)',
                                    width: '100%',
                                    height: '100%',
                                    objectFit: 'cover',
                                    filter: 'brightness(0.9)'
                                }}
                                onError={(e) => {
                                    console.log('배경 이미지 로드 에러, 기본 이미지로 교체');
                                    (e.target as HTMLImageElement).src = per1;
                                }}
                            />
                        )}

                        {/* 오버레이 그라디언트 */}
                        {/* <div style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            width: '100%',
                            height: '100%',
                            borderRadius: '16px',
                            border: '1px solid #e2e8f0',
                            background: 'linear-gradient(rgba(35, 35, 37, 0.05), rgba(0,0,0,0.1))',
                            zIndex: 1
                        }} /> */}

                        {/* 모델 변경 및 제어 버튼들 */}
                        <div style={{
                            position: 'absolute',
                            bottom: '20px',
                            left: '20px',
                            right: '20px',
                            display: 'flex',
                            gap: '8px',
                            zIndex: 50
                        }}>
                            <input
                                id="imageUpload"
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={handleImageUpload}
                            />
                            <button
                                onClick={() => document.getElementById('imageUpload')?.click()}
                                style={{
                                    flex: 1,
                                    backgroundColor: '#023534',
                                    color: '#fffbeb',
                                    border: 'none',
                                    borderRadius: '8px',
                                    padding: '6px 1px',
                            fontSize: '14px',
                                    fontWeight: '400',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                                onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#1d4ed8'}
                                onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#2563eb'}
                            >
                                내 사진
                            </button>
                        <button
                                onClick={() => setShowMannequinModal(true)}
                                style={{
                                    flex: 1,
                                    backgroundColor: '#023534',
                                    color: '#fffbeb',
                                    border: 'none',
                                    borderRadius: '8px',
                                    padding: '6px 1px',
                                    fontSize: '14px',
                                    fontWeight: '400',
                                    cursor: 'pointer',
                                    transition: 'all 0.2s'
                                }}
                                onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#4b5563'}
                                onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#6b7280'}
                            >
                                마네킹
                        </button>
                            {selectedSets.length > 0 && (
                    <button
                                    onClick={() => setSelectedSets([])}
                        style={{
                                        flex: 1,
                                        backgroundColor: '#023534',
                                        color: '#fffbeb',
                            border: 'none',
                            borderRadius: '8px',
                                        padding: '6px 1px',
                                        fontSize: '14px',
                                        fontWeight: '400',
                            cursor: 'pointer',
                                        transition: 'all 0.2s'
                        }}
                                    onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#b91c1c'}
                                    onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#dc2626'}
                    >
                                    초기화
                    </button>
                            )}
                        </div>
                </div>

                        {/* 오른쪽 - 피팅 결과 Swiper 영역 */}
                        <div style={{
                            flex: 1,
                            minHeight: '850px',
                            maxWidth: '750px',
                            
                        }}>
                            {selectedSets.length === 0 ? (
                                /* 옷장이 비어있을 때 + 버튼 표시 */
                                userClosetItems.length === 0 ? (
                                    <div style={{
                                        width: '368px',
                                        height: '650px',
                                        backgroundColor: '#023534',
                                        borderRadius: '16px',
                                        border: '2px dashed #fffbeb',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        textAlign: 'center',
                                        color: '#9ca3af',
                                        transition: 'all 0.5s ease-in-out',
                                        transform: 'scale(1)',
                                        opacity: 1,
                                        cursor: 'pointer'
                                    }}
                                    onClick={() => navigate('/chat')}
                                    onMouseOver={(e) => {
                                        e.currentTarget.style.backgroundColor = '#1a5f5f';
                                        e.currentTarget.style.borderColor = '#fbbf24';
                                        e.currentTarget.style.transform = 'scale(1.02)';
                                    }}
                                    onMouseOut={(e) => {
                                        e.currentTarget.style.backgroundColor = '#023534';
                                        e.currentTarget.style.borderColor = '#fffbeb';
                                        e.currentTarget.style.transform = 'scale(1)';
                                    }}
                                    >
                                        <div>
                                            <div style={{
                                                width: '80px',
                                                height: '80px',
                                                backgroundColor: '#fffbeb',
                                                borderRadius: '50%',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                margin: '0 auto 16px auto',
                                                fontSize: '40px',
                                                color: '#023534',
                                                fontWeight: 'bold',
                                                boxShadow: '0 4px 12px rgba(255, 251, 235, 0.3)'
                                            }}>
                                                +
                                            </div>
                                            <h3 style={{
                                                fontSize: '18px',
                                                fontWeight: '600',
                                                margin: '0 0 8px 0',
                                                color: '#fffbeb'
                                            }}>옷장에 옷을 추가해보세요</h3>
                                            <p style={{
                                                fontSize: '14px',
                                                margin: 0,
                                                lineHeight: '1.5',
                                                color: '#fffbeb',
                                                opacity: '0.7'
                                            }}>
                                                AI와 대화하며<br />
                                                새로운 스타일을 발견해보세요
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    /* 옷이 있지만 선택된 스타일이 없을 때 안내 */
                                    <div style={{
                                        width: '368px',
                                        height: '650px',
                                        backgroundColor: '#023534',
                                        borderRadius: '16px',
                                        border: '2px dashed #fffbeb',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        textAlign: 'center',
                                        color: '#9ca3af',
                                        transition: 'all 0.5s ease-in-out',
                                        transform: 'scale(1)',
                                        opacity: 1
                                    }}>
                                        <div>
                                            <h3 style={{
                                                fontSize: '18px',
                                                fontWeight: '600',
                                                margin: '0 0 8px 0',
                                                color: '#fffbeb'
                                            }}>스타일을 선택하세요</h3>
                                            <p style={{
                                                fontSize: '14px',
                                                margin: 0,
                                                lineHeight: '1.5',
                                                color: '#fffbeb',
                                                opacity: '0.7'
                                            }}>
                                                위에서 스타일을 선택하면<br />
                                                피팅 결과를 확인할 수 있습니다
                                            </p>
                                        </div>
                                    </div>
                                )
                            ) : (
                                /* 피팅 결과 Swiper */
                                <div style={{
                                    position: 'relative',
                                    backgroundColor: '#023534',
                                    border: '2px solid #fffbeb',
                                    borderRadius: '12px',
                                    padding: '20px',
                                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                                    overflow: 'hidden',
                                    height: '650px',
                                    width: '100%',
                                    maxWidth: '750px',
                                    textAlign: 'center',
                                    transition: 'all 0.5s ease-in-out',
                                    transform: 'scale(1)',
                                    opacity: 1
                                }}>
                                    {/* Swiper 헤더 */}
                                    <div style={{
                        display: 'flex',
                                        justifyContent: 'space-between',
                        alignItems: 'center',
                                        marginBottom: '20px'
                                    }}>
                                        <h3 style={{
                                            fontSize: '18px',
                                            fontWeight: '600',
                                            color: '#fffbeb',
                                            margin: 0,
                                            textAlign: 'center',
                                            width: '100%'
                                        }}>Look Slide ({selectedSets.length}개)</h3>
                                    </div>
                                    
                                    {/* 피팅 결과 Swiper */}
                                    <div style={{
                        display: 'flex',
                                        justifyContent: 'center',
                        alignItems: 'center',
                                        width: '100%',
                                        height: '100%',
                                        // boxShadow: '16px 16px 16px rgba(0, 0, 0, 0.1)'
                                    }}>
                                        <Swiper
                                            onSwiper={(swiper) => {
                                                fittingSwiperRef.current = swiper;
                                            }}
                                            effect={'coverflow'}
                                            grabCursor={true}
                                            centeredSlides={true}
                                            slidesPerView={selectedSets.length >= 3 ? 2 : selectedSets.length}
                                            loop={selectedSets.length > 1}
                                            coverflowEffect={{
                                                rotate: 30,
                                                stretch: -40,
                                                depth: 200,
                                                modifier: 1,
                                                slideShadows: false,
     
                                            }}
                                            
                                            pagination={{
                                                clickable: true,
                                                dynamicBullets: true
                                                
                                            }}
                                            navigation={false}
                                            modules={[EffectCoverflow, Pagination]}
                                            className="fitting-swiper"
                                            style={{
                                                padding: '0px 0 40px 0px',
                                                width: '100%',
                                                maxWidth: '900px'
                                            }}
                                        >
                                        {selectedSets.map((set, index) => (
                                            <SwiperSlide key={`fitting-${set.id}-${index}`}>
                                                <div style={{
                                                    position: 'relative',
                                                    width: '320px',
                                                    height: '540px',
                                                    backgroundColor: '#023534',
                                                    borderRadius: '16px',
                                                    overflow: 'hidden',
                                                    // boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
                                                    border: '2px solid #fffbeb',
                                                    margin: '0 auto',
                                                    boxShadow: '24px 24px 24px rgba(0, 0, 0, 0.1)'
                                                    
                                                }}>
                                                    {/* 카드 헤더 */}
                                                    <div style={{
                                                        position: 'absolute',
                                                        top: '12px',
                                                        left: '12px',
                                                        right: '12px',
                                                        zIndex: 30,
                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        alignItems: 'center'
                                                    }}>
                                                        <div style={{
                                                            backgroundColor: '#fffbeb',
                                                            color: '#023534',
                                                            padding: '4px 8px',
                                                            borderRadius: '12px',
                                                            fontSize: '10px',
                                                            fontWeight: '600'
                                                        }}>
                                                            {set.setName}
                                                        </div>
                                                        <button
                                                            onClick={() => setSelectedSets(prev => prev.filter(s => s.id !== set.id))}
                                                            style={{
                                                                width: '20px',
                                                                height: '20px',
                                                                backgroundColor: '#fffbeb',
                                                                color: '#023534',
                        border: 'none',
                                                                borderRadius: '50%',
                        cursor: 'pointer',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                justifyContent: 'center',
                                                                fontSize: '12px',
                                                                fontWeight: 'bold',
                                                                transition: 'all 0.2s'
                                                            }}
                                                            onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = 'rgba(185, 28, 28, 0.9)'}
                                                            onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'rgba(220, 38, 38, 0.9)'}
                                                        >
                                                            ✕
                    </button>
                                                    </div>

                                                    {/* 피팅 이미지 */}
                                                    <img 
                                                        src={set.fittedImageUrl}
                                                        alt={`${set.setName} 피팅 결과`}
                        style={{
                                                            position: 'absolute',
                                                            top: '50%',
                                                            left: '50%',
                                                            transform: 'translate(-50%, -50%)',
                                                            width: '90%',
                                                            height: '80%',
                                                            objectFit: 'contain',
                                                        }}
                                                    />

                                                    {/* 스타일 태그 */}
                                                    <div style={{
                                                        position: 'absolute',
                                                        bottom: '8px',
                                                        left: '8px',
                                                        backgroundColor: 'rgba(0, 0, 0, 0.7)',
                                                        color: 'white',
                                                        padding: '4px 8px',
                                                        borderRadius: '8px',
                                                        fontSize: '10px',
                                                        fontWeight: '500'
                                                    }}>
                                                        {set.style}
                                                    </div>
                                                </div>
                                            </SwiperSlide>
                                        ))}
                                    </Swiper>
                                    </div>
                                </div>
                            )}
                        </div>

                    </div>

                    {/* 세트 선택 안내 */}
                    <div style={{
                        marginTop: '2px',
                        padding: '20px',
                            display: 'flex',
                        flexDirection: 'column',
                            alignItems: 'center',
                        gap: '16px'
                    }}>
                        
                        
                    </div>

                {/* === AI 추천 배너 === */}
                <button 
                    onClick={() => navigate('/chat')}
                    className="absolute left-[calc(50.00%_-_212px)] w-[424px] h-[97px] flex bg-amber-50 rounded-[999px] overflow-hidden hover:shadow-lg cursor-pointer group mb-12"
                    style={{
                        position: 'relative',
                        isolation: 'isolate'
                    }}
                >
                    {/* 물이 차오르는 효과를 위한 배경 레이어 */}
                    <div 
                        className="absolute bg-green-950 rounded-[999px] transition-transform duration-700 ease-out water-fill-layer"
                        style={{
                            top: '-4px',
                            left: '-4px',
                            right: '-4px',
                            bottom: '-4px',
                            zIndex: 1,
                            WebkitTransform: 'translateZ(0) translateY(100%)',
                            transform: 'translateZ(0) translateY(100%)',
                            willChange: 'transform',
                            backfaceVisibility: 'hidden'
                        }}
                    />
                    <style>{`
                        .group:hover .water-fill-layer {
                            -webkit-transform: translateZ(0) translateY(0%) !important;
                            transform: translateZ(0) translateY(0%) !important;
                        }
                    `}</style>
                
                    <div 
                        className="flex flex-col items-center justify-center w-full h-full text-center"
                        style={{
                            position: 'relative',
                            zIndex: 2
                        }}
                    >
                        <h2 className="text-2xl font-bold text-green-950 group-hover:text-amber-100 mb-2 transition-colors duration-500 delay-200">
                            새로운 AI 스타일 추천
                        </h2>
                        <p className="text-green-950/80 group-hover:text-amber-100 text-base transition-colors duration-500 delay-200">
                            AI와 대화하며 더 많은 스타일을 발견해보세요
                        </p>
                </div>
                </button>


            </main>

            
            

            {/* Swiper 커스텀 스타일 */}
            <style>{`
                .closet-swiper {
                    width: 100%;
                    height: auto;
                    overflow: visible;
                }
                .closet-swiper .swiper-wrapper {
                    display: flex;
                    align-items: stretch;
                }
                .closet-swiper .swiper-slide {
                    height: auto;
                    width: 250px;
                    flex-shrink: 0;
                }
                .closet-swiper .swiper-pagination-bullet {
                    background: #2563eb;
                    opacity: 0.5;
                }
                .closet-swiper .swiper-pagination-bullet-active {
                    background: #1d4ed8;
                    opacity: 1;
                }
                .closet-swiper .swiper-pagination {
                    bottom: 10px;
                }
                /* 3D 변형 허용 */
                .closet-swiper .swiper-slide {
                    transform-style: preserve-3d;
                }

                /* 기존 스타일 스와이퍼도 유지 */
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
                    background: #fffbeb;
                    opacity: 0.5;
                }
                .style-swiper .swiper-pagination-bullet-active {
                    background: #fffbeb;
                    opacity: 1;
                }
                .style-swiper .swiper-pagination {
                    bottom: 10px;
                }
                /* Coverflow 효과 강화 */
                .style-swiper .swiper-slide-shadow-left,
                .style-swiper .swiper-slide-shadow-right {
                    border-radius: 12px !important;  /* 그림자도 border-radius 적용 */
                    background: linear-gradient(to right, rgba(1,1,1,0.1), transparent);
                }
                .style-swiper .swiper-slide-shadow-left {
                    border-radius: 12px;
                    background: linear-gradient(to left, rgba(0,0,0,0.1), transparent);
                }
                .style-swiper .swiper-slide-shadow-right {
                    border-radius: 12px !important;
                    background: linear-gradient(to right, rgba(0,0,0,0.1), transparent);
                }
                /* 3D 변형 허용 */
                .style-swiper .swiper-slide {
                    transform-style: preserve-3d;
                }
                
                /* 피팅 Swiper 스타일 */
                .fitting-swiper {
                    width: 100%;
                    height: 100%;
                }
                .fitting-swiper .swiper-slide {
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }
                .fitting-bullet {
                    background: #2563eb !important;
                    opacity: 0.4 !important;
                    width: 8px !important;
                    height: 8px !important;
                    margin: 0 4px !important;
                }
                .fitting-bullet-active {
                    background: #1d4ed8 !important;
                    opacity: 1 !important;
                    transform: scale(1.2) !important;
                }
                .fitting-swiper .swiper-pagination {
                    bottom: 10px !important;
                }
            `}</style>
        </div>
    )
}

export default MainPage;