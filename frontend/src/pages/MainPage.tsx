import { useNavigate } from 'react-router-dom';
import { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import type { CSSProperties } from 'react';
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

// 입어본 사진 이미지 컴포넌트 (로딩 상태 및 fallback 처리)
const FittedImage: React.FC<{
    src: string;
    alt: string;
    style: React.CSSProperties;
}> = ({ src, alt, style }) => {
    const [imageSrc, setImageSrc] = useState(src);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);

    useEffect(() => {
        // URL 유효성 검사
        if (!src || src.trim() === '' || src === 'undefined' || src === 'null') {
            setImageSrc(result1);
            setIsLoading(false);
            setHasError(true);
            return;
        }

        setImageSrc(src);
        setIsLoading(true);
        setHasError(false);
    }, [src]);

    const handleLoad = () => {
        setIsLoading(false);
        setHasError(false);
    };

    const handleError = () => {
        setIsLoading(false);
        if (imageSrc !== result1 && !hasError) {
            setHasError(true);
            setImageSrc(result1); // fallback 이미지로 변경
        }
    };

    return (
        <div style={{ position: 'relative', ...style }}>
            {isLoading && (
                <div
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: '#f3f4f6',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#6b7280'
                    }}
                >
                    로딩중...
                </div>
            )}
            <img
                src={imageSrc}
                alt={alt}
                style={{
                    ...style,
                    opacity: isLoading ? 0 : 1,
                    transition: 'opacity 0.3s ease'
                }}
                onLoad={handleLoad}
                onError={handleError}
            />
        </div>
    );
};

const MainPage = () => {
    const navigate = useNavigate();
    const [isMobile, setIsMobile] = useState<boolean>(false);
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
    }, [displayImage, user?.modelImg]);
    const [userStyles, setUserStyles] = useState<UserStylePreference[]>([]);
    const [styleCategories, setStyleCategories] = useState<StyleCategory[]>([]);
    const [showStyleSelector, setShowStyleSelector] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [selectedSets, setSelectedSets] = useState<RecommendedSet[]>([]);
    const [showImageOptions, setShowImageOptions] = useState(false);
    const [showMannequinModal, setShowMannequinModal] = useState(false);
    const [imageLoading, setImageLoading] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [setToDelete, setSetToDelete] = useState<RecommendedSet | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);
    const [deleteMessage, setDeleteMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);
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

    useEffect(() => {
        const handleResize = () => {
            if (typeof window !== 'undefined') {
                setIsMobile(window.innerWidth <= 768);
            }
        };

        handleResize();
        window.addEventListener('resize', handleResize, { passive: true });
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // userClosetItems가 변경될 때마다 추천 세트 업데이트
    useEffect(() => {
        if (userClosetItems.length >= 0) { // >= 0으로 변경하여 빈 배열도 처리
            fetchRecommendedSets();
        }
    }, [userClosetItems]);

    // 페이지가 다시 포커스될 때 데이터 새로고침
    useEffect(() => {
        const handleFocus = () => {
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
                // 옷장 아이템이 로드된 후 추천 세트는 useEffect에서 자동으로 업데이트됨
            } else {
                setUserClosetItems([]);
            }
        } catch (error) {
            setUserClosetItems([]);
        }
    };

    // 삭제 확인 모달 열기
    const openDeleteModal = (set: RecommendedSet) => {
        setSetToDelete(set);
        setShowDeleteModal(true);
    };

    // 삭제 취소
    const cancelDelete = () => {
        setShowDeleteModal(false);
        setSetToDelete(null);
        setDeleteMessage(null);
    };

    // 세트 전체 삭제 실행
    const confirmDeleteClosetSet = async () => {
        if (!accessToken || !setToDelete) return;

        setDeleteLoading(true);

        try {
            const itemsToDelete = [];

            // 세트에 포함된 실제 아이템들 찾기
            if (setToDelete.top.id !== 0) {
                itemsToDelete.push(setToDelete.top.id);
            }
            if (setToDelete.bottom.id !== 0) {
                itemsToDelete.push(setToDelete.bottom.id);
            }

            // 각 아이템 삭제
            const deletePromises = itemsToDelete.map(async (itemId) => {
                const response = await fetch(`${BASE_URL}/api/closets/items/${itemId}`, {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${accessToken}`,
                    },
                });
                return { itemId, success: response.ok, response };
            });

            const results = await Promise.all(deletePromises);
            const successfulDeletes = results.filter(result => result.success);
            const failedDeletes = results.filter(result => !result.success);

            if (successfulDeletes.length > 0) {
                // 성공적으로 삭제된 아이템들 UI에서 제거
                const deletedItemIds = successfulDeletes.map(result => result.itemId);
                setUserClosetItems(prev => prev.filter(item => !deletedItemIds.includes(item.userClosetId)));

                // 선택된 세트에서도 해당 세트 제거
                setSelectedSets(prev => prev.filter(selectedSet => selectedSet.id !== setToDelete.id));

                if (failedDeletes.length === 0) {
                    setDeleteMessage({type: 'success', text: `'${setToDelete.setName}' 세트가 완전히 삭제되었습니다.`});
                } else {
                    setDeleteMessage({type: 'success', text: `'${setToDelete.setName}' 세트 중 일부 아이템이 삭제되었습니다. (${successfulDeletes.length}/${itemsToDelete.length}개 성공)`});
                }
            } else {
                setDeleteMessage({type: 'error', text: '세트 삭제에 실패했습니다. 삭제 권한을 확인해주세요.'});
            }
        } catch (error) {
            setDeleteMessage({type: 'error', text: '삭제 중 오류가 발생했습니다. 다시 시도해주세요.'});
        } finally {
            setDeleteLoading(false);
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
            } else {
            }
        } catch (error) {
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
                setUserStyles([]); // 빈 배열로 설정
            }
        } catch (error) {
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
                throw new Error(`API 호출 실패: ${response.status}`);
            }
        } catch (error) {
            setStyleCategories([]); // 빈 배열로 설정
        }
    };

    // 입어본 사진이 있는 옷장 아이템들을 RecommendedSet으로 변환
    const convertClosetItemsToRecommendedSets = (items: UserClosetItem[]): RecommendedSet[] => {

        const itemsWithTryOn = items.filter(item => item.tryOnImageUrl);

        // 디버깅용: 모든 아이템의 tryOnImageUrl 상태 확인
        if (items.length > 0) {

            // 최근 4개 아이템의 tryOnImageUrl 상태 확인
            const recentItems = items.slice(-4);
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

        // 항상 실제 옷장 아이템만 표시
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

            } else {
            }
        } catch (error) {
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
            }
        } catch (error) {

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
            }
        } catch (error) {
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
    }
    };

    const mainWrapperStyle = useMemo(() => ({
        minHeight: '100vh',
        backgroundColor: '#023534',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        paddingTop: isMobile ? '64px' : undefined
    }), [isMobile]);

    const mainContentStyle = useMemo((): CSSProperties => ({
        maxWidth: isMobile ? '100%' : '1200px',
        margin: '0 auto',
        padding: isMobile ? '80px 16px 16px 16px' : '100px 24px 20px 24px',
    }), [isMobile]);

    const sectionTitleStyle = useMemo((): CSSProperties => ({
        fontSize: isMobile ? '16px' : '18px',
        fontWeight: 600,
        color: '#fffbeb',
        marginBottom: isMobile ? '16px' : '20px',
        textAlign: 'center'
    }), [isMobile]);

    const swiperContainerStyle = useMemo((): CSSProperties => ({
        position: 'relative',
        borderRadius: '12px',
        border: '2px solid #fffbeb',
        backgroundColor: '#023534',
        padding: isMobile ? '12px' : '20px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
        overflow: 'hidden',
    }), [isMobile]);

    const navButtonStyle = useMemo((): CSSProperties => ({
        width: isMobile ? 40 : 48,
        height: isMobile ? 40 : 48,
        padding: isMobile ? 8 : 12,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
    }), [isMobile]);

    const navIconStyle = useMemo((): CSSProperties => ({
        width: isMobile ? 20 : 24,
        height: isMobile ? 20 : 24
    }), [isMobile]);

    const styleSwiperStyle = useMemo((): CSSProperties => ({
        padding: isMobile ? '16px 0 32px 0' : '20px 0 40px 0',
        width:isMobile ? '100%' : '70%',
        
    }), [isMobile]);

    const getRecommendedItemStyle = useCallback((isSelected: boolean): CSSProperties => ({
        width: '100%',
        backgroundColor: '#023534',
        borderRadius: '12px',
        padding: '12px',
        border: `2px solid ${isSelected ? '#023534' : '#fffbeb'}`,
        transition: 'all 0.3s',
        cursor: 'pointer',
        boxShadow: '16px 16px 16px rgba(0, 0, 0, 0.1)',
        height: '100%',
        minHeight: isMobile ? '240px' : '280px'
    }), [isMobile]);

    const recommendedHeaderRowStyle = useMemo((): CSSProperties => ({
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: isMobile ? '8px' : '12px'
    }), [isMobile]);

    const recommendedTitleStyle = useMemo((): CSSProperties => ({
        fontSize: isMobile ? '14px' : '16px',
        fontWeight: 600,
        color: '#fffbeb',
        margin: 0
    }), [isMobile]);

    const recommendedTagStyle = useMemo((): CSSProperties => ({
        fontSize: isMobile ? '10px' : '11px',
        backgroundColor: '#023534',
        color: 'white',
        padding: isMobile ? '3px 6px' : '4px 8px',
        borderRadius: '12px',
        border: '2px solid #fffbeb',
        fontWeight: 500
    }), [isMobile]);

    const clothingImageWrapperStyle = useMemo((): CSSProperties => ({
        width: '100%',
        height: isMobile ? '120px' : '140px',
        borderRadius: '8px',
        overflow: 'hidden',
        border: '2px solid #fffbeb',
        backgroundColor: '#dcdcdc',
        position: 'relative'
    }), [isMobile]);

    const clothingBottomImageWrapperStyle = useMemo((): CSSProperties => ({
        ...clothingImageWrapperStyle,
        backgroundColor: '#023534'
    }), [clothingImageWrapperStyle]);

    const clothingBadgeStyle = useMemo((): CSSProperties => ({
        position: 'absolute',
        top: '4px',
        left: '4px',
        padding: '2px 6px',
        borderRadius: '4px',
        fontSize: '10px',
        fontWeight: 600
    }), []);

    const clothingBadgeTopStyle = useMemo((): CSSProperties => ({
        ...clothingBadgeStyle,
        backgroundColor: 'rgba(2, 53, 52, 0.8)',
        color: '#fffbeb'
    }), [clothingBadgeStyle]);

    const clothingBadgeBottomStyle = useMemo((): CSSProperties => ({
        ...clothingBadgeStyle,
        backgroundColor: 'rgba(255, 251, 235, 0.9)',
        color: '#023534'
    }), [clothingBadgeStyle]);

    const recommendedImageRowStyle = useMemo((): CSSProperties => ({
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        gap: isMobile ? '8px' : '10px',
        marginBottom: isMobile ? '8px' : '10px'
    }), [isMobile]);

    const clothingImageStyle = useMemo((): CSSProperties => ({
        width: '100%',
        height: '100%',
        objectFit: 'cover'
    }), []);

    const lookSlideTitleStyle = useMemo((): CSSProperties => ({
        fontSize: isMobile ? '16px' : '18px',
        fontWeight: 600,
        color: '#fffbeb',
        margin: 0,
        textAlign: 'center',
        width: '100%'
    }), [isMobile]);

    const lookSlideRemoveButtonStyle = useMemo((): CSSProperties => ({
        width: isMobile ? '18px' : '20px',
        height: isMobile ? '18px' : '20px',
        backgroundColor: '#fffbeb',
        color: '#023534',
        border: 'none',
        borderRadius: '50%',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: isMobile ? '11px' : '12px',
        fontWeight: 'bold',
        transition: 'all 0.2s'
    }), [isMobile]);

    const lookSlideBadgeStyle = useMemo((): CSSProperties => ({
        position: 'absolute',
        bottom: isMobile ? '6px' : '8px',
        left: isMobile ? '6px' : '8px',
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        color: 'white',
        padding: isMobile ? '3px 6px' : '4px 8px',
        borderRadius: '8px',
        fontSize: isMobile ? '9px' : '10px',
        fontWeight: 500
    }), [isMobile]);

    const plusBadgeStyle = useMemo((): CSSProperties => ({
        width: isMobile ? '64px' : '80px',
        height: isMobile ? '64px' : '80px',
        backgroundColor: '#fffbeb',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: isMobile ? '16px' : '20px',
        fontSize: '40px',
        color: '#023534',
        fontWeight: 'bold',
        boxShadow: '0 4px 12px rgba(255, 251, 235, 0.3)'
    }), [isMobile]);

    const emptyCardBaseStyle = useMemo((): CSSProperties => ({
        width: isMobile ? '100%' : '368px',
        height: isMobile ? '320px' : '650px',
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
    }), [isMobile]);

    const interactiveEmptyCardStyle = useMemo((): CSSProperties => ({
        ...emptyCardBaseStyle,
        cursor: 'pointer'
    }), [emptyCardBaseStyle]);

    const staticEmptyCardStyle = useMemo((): CSSProperties => ({
        ...emptyCardBaseStyle,
        cursor: 'default'
    }), [emptyCardBaseStyle]);

    const emptyCardTitleStyle = useMemo((): CSSProperties => ({
        fontSize: isMobile ? '16px' : '18px',
        fontWeight: 600,
        margin: '0 0 8px 0',
        color: '#fffbeb'
    }), [isMobile]);

    const emptyCardDescriptionStyle = useMemo((): CSSProperties => ({
        fontSize: isMobile ? '12px' : '14px',
        margin: 0,
        lineHeight: '1.5',
        color: '#fffbeb',
        opacity: 0.7
    }), []);

    const emptyCardContentStyle = useMemo((): CSSProperties => ({
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isMobile ? '0 32px' : '0px'
    }), []);

    const mannequinPanelStyle = useMemo((): CSSProperties => ({
        position: 'relative',
        width: isMobile ? '100%' : '368px',
        height: isMobile ? '450px' : '650px',
        backgroundColor: '#ffffff',
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
        zIndex: 20,
        flexShrink: 0,
        marginTop: isMobile ? '20px' : 0,
        marginBottom: isMobile ? '20px' : 0
    }), [isMobile]);

    const mannequinButtonRowStyle = useMemo((): CSSProperties => ({
        position: 'absolute',
        bottom: isMobile ? '16px' : '20px',
        left: isMobile ? '16px' : '20px',
        right: isMobile ? '16px' : '20px',
        display: 'flex',
        gap: isMobile ? '6px' : '8px',
        zIndex: 50
    }), [isMobile]);

    const mannequinActionButtonStyle = useMemo((): CSSProperties => ({
        flex: 1,
        backgroundColor: '#023534',
        color: '#fffbeb',
        border: 'none',
        borderRadius: '8px',
        padding: isMobile ? '8px 0' : '6px 1px',
        fontSize: '14px',
        fontWeight: 400,
        cursor: 'pointer',
        transition: 'all 0.2s'
    }), [isMobile]);

    const lookSlideHeaderStyle = useMemo((): CSSProperties => ({
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: isMobile ? '16px' : '20px'
    }), [isMobile]);

    const lookSlideContainerStyle = useMemo((): CSSProperties => ({
        position: 'relative',
        backgroundColor: '#023534',
        border: '2px solid #fffbeb',
        borderRadius: '12px',
        padding: isMobile ? '16px' : '20px',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
        overflow: 'hidden',
        height: isMobile ? '520px' : '650px',
        width: '100%',
        maxWidth: isMobile ? '100%' : '750px',
        textAlign: 'center',
        transition: 'all 0.5s ease-in-out',
        transform: 'scale(1)',
        opacity: 1
    }), [isMobile]);

    const lookSlideCardStyle = useMemo((): CSSProperties => ({
        position: 'relative',
        width: isMobile ? '260px' : '320px',
        height: isMobile ? '440px' : '540px',
        backgroundColor: '#023534',
        borderRadius: '16px',
        overflow: 'hidden',
        border: '2px solid #fffbeb',
        margin: '0 auto',
        boxShadow: '24px 24px 24px rgba(0, 0, 0, 0.1)'
    }), [isMobile]);

    const infoSectionWrapperStyle = useMemo((): CSSProperties => ({
        marginTop: '2px',
        padding: isMobile ? '8px' : '10px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '8px'
    }), [isMobile]);

    const aiBannerWrapperStyle = useMemo((): CSSProperties => ({
        width: '100%',
        display: 'flex',
        justifyContent: 'start',
        marginTop: isMobile ? '16px' : '30px',
    }), [isMobile]);

    const aiBannerClass = useMemo((): string => (
        isMobile
            ? 'w-full h-[88px] flex bg-amber-50 rounded-[999px] overflow-hidden hover:shadow-lg cursor-pointer group'
            : 'w-[424px] h-[97px] flex bg-amber-50 rounded-[999px] overflow-hidden hover:shadow-lg cursor-pointer group'
    ), [isMobile]);

    const aiBannerStyle = useMemo((): CSSProperties => ({
        isolation: 'isolate' as const,
        position: 'relative' as const
    }), []);

    const lookSlideCardHeaderStyle = useMemo((): CSSProperties => ({
        position: 'absolute',
        top: isMobile ? '10px' : '12px',
        left: isMobile ? '10px' : '12px',
        right: isMobile ? '10px' : '12px',
        zIndex: 30,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    }), [isMobile]);

    const lookSlideCardTitleStyle = useMemo((): CSSProperties => ({
        backgroundColor: '#fffbeb',
        color: '#023534',
        padding: isMobile ? '3px 6px' : '4px 8px',
        borderRadius: '12px',
        fontSize: isMobile ? '9px' : '10px',
        fontWeight: 600
    }), [isMobile]);

    const lookSlideImageStyle = useMemo((): CSSProperties => ({
        position: 'absolute' as const,
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: isMobile ? '92%' : '90%',
        height: isMobile ? '78%' : '80%',
        objectFit: 'contain'
    }), [isMobile]);

    const fittingLayoutStyle = useMemo((): CSSProperties => ({
        display: 'flex',
        flexDirection: isMobile ? 'column' : 'row',
        gap: isMobile ? '16px' : '24px',
        justifyContent: 'center',
        alignItems: isMobile ? 'center' : 'flex-start',
        width: '100%',
        maxWidth: '1200px',
        marginTop: isMobile ? '0px' : '80px'
    }), [isMobile]);

    const fittingEmptyWrapperStyle = useMemo((): CSSProperties => ({
        flex: 1,
        minHeight: isMobile ? 'auto' : '850px',
        maxWidth: isMobile ? '100%' : '750px',
        
    }), [isMobile]);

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
        <div style={mainWrapperStyle}>
            {/* Header Component */}
            <Header 
                onMenuToggle={() => setIsMenuOpen(!isMenuOpen)}
                isMenuOpen={isMenuOpen}
                showLoginButton={!isLoggedIn}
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
                                    color: '#111827',
                                    fontFamily: 'YeogiOttaeJalnanGothic, sans-serif'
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
                                        color: '#374151',
                                        fontFamily: 'Inter-Medium, sans-serif'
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
                                        color: '#374151',
                                        fontFamily: 'Inter-Medium, sans-serif'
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
                                        color: '#374151',
                                        fontFamily: 'Inter-Medium, sans-serif'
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
                                        color: '#374151',
                                        fontFamily: 'Inter-Medium, sans-serif'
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
                                        fontSize: '14px',
                                        fontFamily: 'Helvetica, sans-serif'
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
                        justifyContent: 'center',
                        padding: isMobile ? '16px' : '0'
                    }}
                    onClick={() => setShowMannequinModal(false)}
                >
                    <div
                        style={{
                            backgroundColor: 'white',
                            borderRadius: isMobile ? '12px' : '16px',
                            padding: isMobile ? '20px' : '24px',
                            maxWidth: isMobile ? '420px' : '600px',
                            width: '100%',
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
                            marginBottom: isMobile ? '16px' : '24px'
                        }}>
                            <h2 style={{
                                fontSize: isMobile ? '18px' : '20px',
                                fontWeight: 'bold',
                                margin: 0,
                                color: '#1f2937'
                            }}>마네킹 선택</h2>
                            <button
                                onClick={() => setShowMannequinModal(false)}
                                style={{
                                    width: isMobile ? '28px' : '32px',
                                    height: isMobile ? '28px' : '32px',
                                    backgroundColor: '#f3f4f6',
                                    border: 'none',
                                    borderRadius: '8px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    cursor: 'pointer',
                                    fontSize: isMobile ? '14px' : '16px',
                                    color: '#6b7280'
                                }}
                            >
                                ✕
                            </button>
                        </div>

                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: isMobile ? 'repeat(auto-fit, minmax(120px, 1fr))' : 'repeat(auto-fit, minmax(150px, 1fr))',
                            gap: isMobile ? '12px' : '16px'
                        }}>
                            {mannequins.map((mannequin) => (
                                <div
                                    key={mannequin.id}
                                    onClick={() => handleSelectMannequin(mannequin.image, mannequin.name)}
                                    style={{
                                        border: '2px solid #e5e7eb',
                                        borderRadius: isMobile ? '10px' : '12px',
                                        padding: isMobile ? '10px' : '12px',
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
                                        height: isMobile ? '160px' : '200px',
                                        borderRadius: '8px',
                                        overflow: 'hidden',
                                        marginBottom: isMobile ? '6px' : '8px',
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
                                        fontSize: isMobile ? '13px' : '14px',
                                        fontWeight: '500',
                                        color: '#374151',
                                        textAlign: 'center',
                                        margin: 0
                                    }}>
                                        {mannequin.name}
                                    </p>
                                    <p style={{
                                        fontSize: isMobile ? '11px' : '12px',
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

            {/* === 삭제 확인 모달 === */}
            {showDeleteModal && setToDelete && (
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
                        justifyContent: 'center',
                        padding: isMobile ? '16px' : '0'
                    }}
                    onClick={deleteLoading ? undefined : cancelDelete}
                >
                    <div
                        style={{
                            backgroundColor: 'white',
                            borderRadius: isMobile ? '12px' : '16px',
                            padding: isMobile ? '20px' : '24px',
                            maxWidth: isMobile ? '320px' : '400px',
                            width: '100%',
                            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
                            textAlign: 'center'
                        }}
                        onClick={e => e.stopPropagation()}
                    >
                        {deleteMessage ? (
                            // 삭제 결과 메시지
                            <>
                                <div style={{
                                    marginBottom: isMobile ? '16px' : '20px'
                                }}>
                                    <div style={{
                                        fontSize: isMobile ? '40px' : '48px',
                                        marginBottom: '8px'
                                    }}>
                                        {deleteMessage.type === 'success' ? '✅' : '❌'}
                                    </div>
                                    <h3 style={{
                                        fontSize: isMobile ? '16px' : '18px',
                                        fontWeight: 'bold',
                                        margin: 0,
                                        color: deleteMessage.type === 'success' ? '#059669' : '#dc2626'
                                    }}>
                                        {deleteMessage.type === 'success' ? '삭제 완료' : '삭제 실패'}
                                    </h3>
                                </div>
                                <p style={{
                                    fontSize: isMobile ? '14px' : '15px',
                                    color: '#374151',
                                    margin: '0 0 20px 0',
                                    lineHeight: 1.5
                                }}>
                                    {deleteMessage.text}
                                </p>
                                <button
                                    onClick={cancelDelete}
                                    style={{
                                        backgroundColor: '#10b981',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: '8px',
                                        padding: isMobile ? '10px 20px' : '12px 24px',
                                        fontSize: isMobile ? '14px' : '15px',
                                        fontWeight: '600',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s'
                                    }}
                                    onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#059669'}
                                    onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#10b981'}
                                >
                                    확인
                                </button>
                            </>
                        ) : (
                            // 삭제 확인
                            <>
                                <div style={{
                                    marginBottom: isMobile ? '16px' : '20px'
                                }}>
                                    <div style={{
                                        fontSize: isMobile ? '40px' : '48px',
                                        marginBottom: '8px'
                                    }}>
                                        🗑️
                                    </div>
                                    <h3 style={{
                                        fontSize: isMobile ? '16px' : '18px',
                                        fontWeight: 'bold',
                                        margin: 0,
                                        color: '#1f2937'
                                    }}>
                                        세트 삭제
                                    </h3>
                                </div>
                                <p style={{
                                    fontSize: isMobile ? '14px' : '15px',
                                    color: '#374151',
                                    margin: '0 0 20px 0',
                                    lineHeight: 1.5
                                }}>
                                    <strong>'{setToDelete.setName}'</strong> 세트를 삭제하시겠습니까?
                                    <br /><br />
                                    세트에 포함된 모든 아이템이 삭제되며,<br />
                                    삭제된 아이템은 복구할 수 없습니다.
                                </p>
                                <div style={{
                                    display: 'flex',
                                    gap: isMobile ? '8px' : '12px',
                                    justifyContent: 'center'
                                }}>
                                    <button
                                        onClick={cancelDelete}
                                        disabled={deleteLoading}
                                        style={{
                                            backgroundColor: '#6b7280',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '8px',
                                            padding: isMobile ? '10px 16px' : '12px 20px',
                                            fontSize: isMobile ? '14px' : '15px',
                                            fontWeight: '600',
                                            cursor: deleteLoading ? 'not-allowed' : 'pointer',
                                            opacity: deleteLoading ? 0.5 : 1,
                                            transition: 'all 0.2s'
                                        }}
                                        onMouseOver={(e) => !deleteLoading && ((e.target as HTMLElement).style.backgroundColor = '#4b5563')}
                                        onMouseOut={(e) => !deleteLoading && ((e.target as HTMLElement).style.backgroundColor = '#6b7280')}
                                    >
                                        취소
                                    </button>
                                    <button
                                        onClick={confirmDeleteClosetSet}
                                        disabled={deleteLoading}
                                        style={{
                                            backgroundColor: deleteLoading ? '#9ca3af' : '#dc2626',
                                            color: 'white',
                                            border: 'none',
                                            borderRadius: '8px',
                                            padding: isMobile ? '10px 16px' : '12px 20px',
                                            fontSize: isMobile ? '14px' : '15px',
                                            fontWeight: '600',
                                            cursor: deleteLoading ? 'not-allowed' : 'pointer',
                                            opacity: deleteLoading ? 0.7 : 1,
                                            transition: 'all 0.2s'
                                        }}
                                        onMouseOver={(e) => !deleteLoading && ((e.target as HTMLElement).style.backgroundColor = '#b91c1c')}
                                        onMouseOut={(e) => !deleteLoading && ((e.target as HTMLElement).style.backgroundColor = '#dc2626')}
                                    >
                                        {deleteLoading ? (
                                            <>
                                                <span style={{ marginRight: '6px' }}>⏳</span>
                                                삭제중...
                                            </>
                                        ) : (
                                            '삭제'
                                        )}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* === 메인 콘텐츠 === */}
            <main style={mainContentStyle}>

                    {/* === 추천 스타일 스와이프 영역 === */}
                    <div style={{ marginBottom: '20px' }}>
                        <h3 style={{...sectionTitleStyle, fontFamily: 'YeogiOttaeJalnanGothic, sans-serif'}}>{user?.nickName || '사용자'}'s Fitting Room</h3>

                        <div style={swiperContainerStyle}>
                            {/* 커스텀 이전 버튼 */}
                            <button
                                onClick={() => swiperRef.current?.slidePrev()}
                                className="absolute left-2 top-1/2 transform -translate-y-1/2 z-10 bg-white shadow-lg hover:shadow-xl rounded-full border border-gray-200 hover:border-blue-500 transition-all duration-200"
                                style={navButtonStyle}
                            >
                                <svg className="text-gray-600 hover:text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={navIconStyle}>
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>

                            {/* 커스텀 다음 버튼 */}
                            <button
                                onClick={() => swiperRef.current?.slideNext()}
                                className="absolute right-2 top-1/2 transform -translate-y-1/2 z-10 bg-white shadow-lg hover:shadow-xl rounded-full border border-gray-200 hover:border-blue-500 transition-all duration-200"
                                style={navButtonStyle}
                            >
                                <svg className="text-gray-600 hover:text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={navIconStyle}>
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
                                style={styleSwiperStyle}
                            >
                                {recommendedSets.length === 0 ? (
                                    // 옷장이 비어있을 때 + 버튼 슬라이드
                                    <SwiperSlide key="add-clothes">
                                        <div
                                            style={{
                                                width:isMobile ? '100%' : '368px',
                                                backgroundColor: '#023534',
                                                borderRadius: '12px',
                                                padding: '12px',
                                                border: '2px dashed #fffbeb',
                                                transition: 'all 0.3s',
                                                cursor: 'pointer',
                                                boxShadow: '16px 16px 16px rgba(0, 0, 0, 0.1)',
                                                height: '100%',
                                                minHeight:isMobile ? '240px' : '280px',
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
                                            <div style={emptyCardContentStyle}>
                                                <div style={plusBadgeStyle}>+</div>
                                                
                                                <p style={emptyCardDescriptionStyle}>
                                                    AI와 대화하며<br />
                                                    옷장을 채워보세요
                                                </p>
                                            </div>
                                        </div>
                                    </SwiperSlide>
                                ) : (
                                    recommendedSets.map((set) => (
                                    <SwiperSlide key={`style-${set.id} `}>
                                        <div
                                        style={getRecommendedItemStyle(selectedSets.some(s => s.id === set.id))}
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
                                        <div style={recommendedHeaderRowStyle}>
                                            <h4 style={recommendedTitleStyle}>{set.setName}</h4>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <span style={recommendedTagStyle}>{set.style}</span>
                                                {/* 세트 삭제 버튼 */}
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        openDeleteModal(set);
                                                    }}
                                                    style={{
                                                        width: '24px',
                                                        height: '24px',
                                                        backgroundColor: 'rgba(220, 38, 38, 0.9)',
                                                        color: 'white',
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
                                                    onMouseOver={(e) => {
                                                        (e.target as HTMLElement).style.backgroundColor = 'rgba(185, 28, 28, 0.9)';
                                                        (e.target as HTMLElement).style.transform = 'scale(1.1)';
                                                    }}
                                                    onMouseOut={(e) => {
                                                        (e.target as HTMLElement).style.backgroundColor = 'rgba(220, 38, 38, 0.9)';
                                                        (e.target as HTMLElement).style.transform = 'scale(1)';
                                                    }}
                                                    title={`${set.setName} 세트 삭제`}
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        </div>

                                        {/* 상의/하의 이미지 - 좌우 배치 */}
                                        <div style={recommendedImageRowStyle}>
                                            {/* 상의 */}
                                            <div
                                                style={{
                                                    flex: 1,
                                                    textAlign: 'center',
                                                    cursor: 'pointer'
                                                }}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    // 세트의 입어본 사진을 피팅룸에 표시
                                                    setSelectedSets([set]);
                                                }}
                                            >
                                                <div style={clothingImageWrapperStyle}>
                                                    <img
                                                        src={set.top.imageUrl}
                                                        alt="상의 이미지"
                                                        crossOrigin="anonymous"
                                                        style={clothingImageStyle}
                                                        onLoad={() => {
                                                        }}
                                                        onError={(e) => {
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
                                                    <div style={clothingBadgeTopStyle}>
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
                                                    // 세트의 입어본 사진을 피팅룸에 표시
                                                    setSelectedSets([set]);
                                                }}
                                            >
                                                <div style={clothingBottomImageWrapperStyle}>
                                                    <img
                                                        src={set.bottom.imageUrl}
                                                        alt="하의 이미지"
                                                        crossOrigin="anonymous"
                                                        style={clothingImageStyle}
                                                        onLoad={() => {
                                                        }}
                                                        onError={(e) => {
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
                                                    <div style={clothingBadgeBottomStyle}>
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

                   

                    {/* 가상 피팅 영역 - 좌우 분할 레이아웃 */}
                    <div style={fittingLayoutStyle}>
                        {/* 왼쪽 - 가상 피팅 영역 */}
                        <div style={mannequinPanelStyle}>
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

                            {/* 모델 변경 및 제어 버튼들 */}
                            <div style={mannequinButtonRowStyle}>
                                <input
                                    id="imageUpload"
                                    type="file"
                                    accept="image/*"
                                    style={{ display: 'none' }}
                                    onChange={handleImageUpload}
                                />
                                <button
                                    onClick={() => document.getElementById('imageUpload')?.click()}
                                    style={mannequinActionButtonStyle}
                                    onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#1d4ed8'}
                                    onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#2563eb'}
                                >
                                    내 사진
                                </button>
                            <button
                                    onClick={() => setShowMannequinModal(true)}
                                    style={mannequinActionButtonStyle}
                                    onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#4b5563'}
                                    onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#6b7280'}
                                >
                                    마네킹
                                </button>
                                {selectedSets.length > 0 && (
                        <button
                                        onClick={() => setSelectedSets([])}
                                        style={mannequinActionButtonStyle}
                                        onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = '#b91c1c'}
                                        onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = '#dc2626'}
                        >
                                        초기화
                        </button>
                                )}
                            </div>
                        </div>

                        {/* 오른쪽 - 피팅 결과 Swiper 영역 */}
                        <div style={fittingEmptyWrapperStyle}>
                            {selectedSets.length === 0 ? (
                                /* 옷장이 비어있을 때 + 버튼 표시 */
                                userClosetItems.length === 0 ? (
                                    <div
                                        style={interactiveEmptyCardStyle}
                                        onClick={() => navigate('/chat')}
                                        onMouseOver={(e) => {
                                            const target = e.currentTarget as HTMLDivElement;
                                            target.style.backgroundColor = '#1a5f5f';
                                            target.style.borderColor = '#fbbf24';
                                            target.style.transform = 'scale(1.02)';
                                        }}
                                        onMouseOut={(e) => {
                                            const target = e.currentTarget as HTMLDivElement;
                                            target.style.backgroundColor = '#023534';
                                            target.style.borderColor = '#fffbeb';
                                            target.style.transform = 'scale(1)';
                                        }}
                                    >
                                        <div style={emptyCardContentStyle}>
                                            <div style={plusBadgeStyle}>
                                                +
                                            </div>
                                            <h3 style={emptyCardTitleStyle}>옷장에 옷을 추가해보세요</h3>
                                            <p style={emptyCardDescriptionStyle}>
                                                AI와 대화하며<br />
                                                새로운 스타일을 발견해보세요
                                            </p>
                                        </div>
                                    </div>
                                ) : (
                                    /* 옷이 있지만 선택된 스타일이 없을 때 안내 */
                                    <div style={staticEmptyCardStyle}>
                                        <div style={emptyCardContentStyle}>
                                            <h3 style={emptyCardTitleStyle}>스타일을 선택하세요</h3>
                                            <p style={emptyCardDescriptionStyle}>
                                                위에서 스타일을 선택하면<br />
                                                피팅 결과를 확인할 수 있습니다
                                            </p>
                                        </div>
                                    </div>
                                )
                            ) : (
                                /* 피팅 결과 Swiper */
                                        <div style={lookSlideContainerStyle}>
                                    {/* Swiper 헤더 */}
                                    <div style={lookSlideHeaderStyle}>
                                            <h3 style={lookSlideTitleStyle}>Look Slide ({selectedSets.length}개)</h3>
                                    </div>
                                    
                                    {/* 피팅 결과 Swiper */}
                                    <div style={{
                        display: 'flex',
                                        justifyContent: 'center',
                        alignItems: 'center',
                                        width: '100%',
                                        height: '100%'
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
                                                <div style={lookSlideCardStyle}>
                                                    {/* 카드 헤더 */}
                                                    <div style={lookSlideCardHeaderStyle}>
                                                        <div style={lookSlideCardTitleStyle}>
                                                            {set.setName}
                                                        </div>
                                                        <button
                                                            onClick={() => setSelectedSets(prev => prev.filter(s => s.id !== set.id))}
                                                            style={lookSlideRemoveButtonStyle}
                                                            onMouseOver={(e) => (e.target as HTMLElement).style.backgroundColor = 'rgba(185, 28, 28, 0.9)'}
                                                            onMouseOut={(e) => (e.target as HTMLElement).style.backgroundColor = 'rgba(220, 38, 38, 0.9)'}
                                                        >
                                                            ✕
                    </button>
                                                    </div>

                                                    {/* 피팅 이미지 */}
                                                    <FittedImage
                                                        src={set.fittedImageUrl}
                                                        alt={`${set.setName} 피팅 결과`}
                                                        style={lookSlideImageStyle}
                                                    />

                                                    {/* 스타일 태그 */}
                                                    <div style={lookSlideBadgeStyle}>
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
                    <div style={infoSectionWrapperStyle}>
                    </div>

                {/* === AI 추천 배너 === */}
                <div style={aiBannerWrapperStyle}>
                <button 
                    onClick={() => navigate('/chat')}
                    className={`${!isMobile ? 'absolute left-[calc(50.00%_-_212px)]' : ''} ${aiBannerClass}`}
                    style={aiBannerStyle}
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
                        <h2 className="text-2xl font-bold text-green-950 
                        group-hover:text-amber-100 mb-2 transition-colors duration-500 delay-200"
                        style={{
                            fontSize: isMobile ? '18px' : '24px',
                            fontWeight: 'bold',
                            fontFamily: 'YeogiOttaeJalnanGothic, sans-serif',
                            marginBottom: '8px',
                            transition: 'all 0.5s ease-in-out'
                        }}
                        >
                            새로운 AI 스타일 추천
                        </h2>
                        <p className="text-green-950/80 group-hover:text-amber-100
                         text-base transition-colors duration-500 delay-200"
                         style={{
                            fontSize: isMobile ? '14px' : '16px',
                            fontWeight: 'bold',
                            fontFamily: 'Inter-Medium, sans-serif',
                            marginBottom: '8px',
                            transition: 'all 0.5s ease-in-out'
                         }}
                         >
                            AI와 대화하며 더 많은 스타일을 발견해보세요
                        </p>
                </div>
                </button>

                </div>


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