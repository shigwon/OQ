import React, {useState} from 'react';
import useUserStore from '../../stores/authStore';
import top1 from '../../assets/samples/top6.png';
import bottom1 from '../../assets/samples/skirt1.png';
import TryOnModal from './TryOnModal';
import { urlToFile } from './urlToFile.ts';
import api from '../../utils/api';

interface ClothingItem {
  category: string;
  item: string;
  color: string;
  material: string;
  imageBase64?: string;
}

interface ClothingRecommendation {
  title: string;
  description: string;
  items: ClothingItem[];
  styling_tips: string;
  tpo_reason?: string;
}

interface ClothingRecommendationModalProps {
  isOpen: boolean;
  onClose: () => void;
  recommendations: ClothingRecommendation[];
  // top?:File | null;
  // bottom?:File | null;
}

const ClothingRecommendationModal: React.FC<ClothingRecommendationModalProps> = ({
  isOpen,
  onClose,
  recommendations,
  // top,
  // bottom,
}) => {
  if (!isOpen) return null;

  const user = useUserStore((state) => state.user);
  const modelImg = user?.modelImg;

  const [tryOnUrl, setTryOnUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showTryOnModal, setShowTryOnModal] = useState(false);
  const [resultFile, setResultFile] = useState<File | null>(null);
  const [currentRecommendation, setCurrentRecommendation] = useState<ClothingRecommendation | null>(null);
  const [tryOnCache, setTryOnCache] = useState<{[key: string]: string}>({});

  const [file, setFile] = useState<File | null>(null);


  const API_URL = "https://www.ailabapi.com/api/portrait/editing/try-on-clothes-pro";
  const RESULT_URL = "https://www.ailabapi.com/api/common/query-async-task-result";
  const API_KEY = "api";

  console.log("내 상태", user);
  console.log("모델 이미지",modelImg);


  // S3 URL → File 변환 (CORS 우회)
  const fetchImageAsFile = async (): Promise<File | null> => {
    if (!modelImg) return null;

    try {
      console.log("프록시를 통한 이미지 요청:", modelImg);

      // 백엔드를 통한 이미지 프록시 요청
      const response = await api.get('/api/proxy/image', {
        params: { url: modelImg },
        responseType: 'blob',
        timeout: 15000 // 15초 타임아웃
      });

      const blob = response.data;
      const type = blob.type.startsWith("image/") ? blob.type : "image/png";
      const downloadedFile = new File([blob], "model.png", { type });

      console.log("프록시를 통한 이미지 다운로드 성공");
      setFile(downloadedFile);
      return downloadedFile;
    } catch (err: any) {
      console.error("프록시 이미지 다운로드 에러:", err);
      console.error("에러 상세:", err.response?.status, err.response?.data);

      // 백업: 직접 fetch 시도 (CORS 허용되는 경우)
      try {
        console.log("직접 다운로드 시도:", modelImg);
        const directResponse = await fetch(modelImg, {
          method: "GET",
          mode: 'cors'
        });

        if (!directResponse.ok) {
          throw new Error(`HTTP ${directResponse.status}: ${directResponse.statusText}`);
        }

        const blob = await directResponse.blob();
        const type = blob.type.startsWith("image/") ? blob.type : "image/png";
        const downloadedFile = new File([blob], "model.png", { type });

        console.log("직접 다운로드 성공");
        setFile(downloadedFile);
        return downloadedFile;
      } catch (directErr: any) {
        console.error("직접 다운로드도 실패:", directErr);

        // 더 구체적인 에러 메시지
        let errorMessage = "모델 이미지를 불러올 수 없습니다.";
        if (err.response?.status === 500) {
          errorMessage += " 백엔드 서버 오류가 발생했습니다.";
        } else if (directErr.name === 'TypeError' && directErr.message.includes('fetch')) {
          errorMessage += " CORS 정책으로 인해 직접 접근이 차단되었습니다.";
        }

        alert(errorMessage);
        return null;
      }
    }
  };

  console.log("추천 데이터", recommendations)

  const processMarkdown = (text: string): string => {
    if (!text) return '';
    return text
      .replace(/\*\*([^*]+)\*\*/g, '$1')
      .replace(/\n/g, '<br/>');
  };

  // 캐시 키 생성 함수
  const generateCacheKey = (recommendation: ClothingRecommendation): string => {
    const topItem = recommendation.items.find(item => item.category === '상의');
    const bottomItem = recommendation.items.find(item => item.category === '하의' || item.category === '스커트');

    const key = `${user?.userId || 'guest'}_${topItem?.item || 'none'}_${bottomItem?.item || 'none'}`;
    return key;
  };

  const handleTryOn = async (personFile: File, recommendation: ClothingRecommendation) => {
    try {
      if (!personFile) {
        alert("사용자 이미지가 없습니다.");
        return;
      }

      // 캐시 확인
      const cacheKey = generateCacheKey(recommendation);

      // 로컬스토리지에서 캐시 확인
      const cachedTryOnResults = JSON.parse(localStorage.getItem('tryOnCache') || '{}');

      if (cachedTryOnResults[cacheKey]) {
        console.log('캐시된 버추얼 트라이온 결과 사용:', cacheKey);
        setTryOnUrl(cachedTryOnResults[cacheKey]);
        setShowTryOnModal(true);
        return;
      }

      setLoading(true);
      console.log('새로운 버추얼 트라이온 API 호출:', cacheKey);

      // DB에서 받은 실제 옷 이미지 사용
      const topItem = recommendation.items.find(item => item.category === '상의');
      const bottomItem = recommendation.items.find(item => item.category === '하의' || item.category === '스커트');

      let topFile: File | null = null;
      let bottomFile: File | null = null;

      // 상의 이미지 처리
      if (topItem && topItem.imageBase64) {
        const topBlob = await fetch(`data:image/jpeg;base64,${topItem.imageBase64}`).then(res => res.blob());
        topFile = new File([topBlob], 'top.jpg', { type: 'image/jpeg' });
      } else {
        // 백업으로 기본 이미지 사용
        topFile = await urlToFile(top1, "top.png");
      }

      // 하의 이미지 처리
      if (bottomItem && bottomItem.imageBase64) {
        const bottomBlob = await fetch(`data:image/jpeg;base64,${bottomItem.imageBase64}`).then(res => res.blob());
        bottomFile = new File([bottomBlob], 'bottom.jpg', { type: 'image/jpeg' });
      } else if (bottom1) {
        // 백업으로 기본 이미지 사용
        bottomFile = await urlToFile(bottom1, "bottom.png");
      }

      const formData = new FormData();
      formData.append("task_type", "async");
      formData.append("person_image", personFile);
      formData.append("top_garment", topFile);
      if (bottomFile) {
        formData.append("bottom_garment", bottomFile);
      }
      formData.append("resolution", "-1");
      formData.append("restore_face", "true");

      for (const [key, value] of formData.entries()) {
        console.log(key, value);
      }

      // 1. 합성 요청
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "ailabapi-api-key": API_KEY },
        body: formData,
      });

      const data = await res.json();
      console.log("합성 요청 응답:", data);

      if (!data.task_id) {
        alert("task_id를 받지 못했습니다.");
        return;
      }

      const taskId = data.task_id;

      // 2. 결과 조회 (폴링)
      let resultImg: string | null = null;
      for (let i = 0; i < 10; i++) {
        const resultRes = await fetch(
          `${RESULT_URL}?task_id=${encodeURIComponent(taskId)}`,
          {
            method: "GET",
            headers: { "ailabapi-api-key": API_KEY },
          }
        );
        const resultData = await resultRes.json();
        console.log("조회 결과:", resultData);

        if (resultData.task_status === 2 && resultData.output?.image_url) {
          resultImg = resultData.output.image_url;
          break;
        }
        if (resultData.task_status === 3) {
          alert("합성 실패");
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }

      if (resultImg) {
        setTryOnUrl(resultImg);
        setShowTryOnModal(true); // 🔥 결과 모달 열기

        // 캐시에 결과 저장
        const updatedCache = { ...cachedTryOnResults, [cacheKey]: resultImg };
        localStorage.setItem('tryOnCache', JSON.stringify(updatedCache));
        console.log('버추얼 트라이온 결과 캐시 저장:', cacheKey);

        // ✅ URL → File 변환해서 state에 저장
        try {
          const res = await fetch(resultImg);
          const blob = await res.blob();
          const type = blob.type && blob.type.startsWith("image/") ? blob.type : "image/jpeg";
          const file = new File([blob], "result.jpg", { type });
          setResultFile(file);

          console.log("최종 결과 File 변환 완료:", file);
        } catch (err) {
          console.error("결과 URL → File 변환 실패:", err);
        }

      } else {
        alert("결과를 가져올 수 없습니다.");
      }
    } catch (err) {
      console.error(err);
      alert("미리보기 실패");
    } finally {
      setLoading(false);
    }
  };


  const getItemImage = (category: string, item: string, imageBase64?: string) => {
    console.log('getItemImage 호출:', { category, item, imageBase64: imageBase64 ? 'Base64 데이터 있음' : '없음' });
    if (imageBase64) {
      const imageUrl = `data:image/jpeg;base64,${imageBase64}`;
      console.log('Base64 이미지 URL 생성:', imageUrl.substring(0, 50) + '...');
      return imageUrl;
    }
    const imageMap: { [key: string]: string } = {
      '상의': top1,
      '하의': bottom1,
      '스커트': bottom1
    };
    console.log('기본 이미지 사용:', imageMap[category]);
    return imageMap[category];
  };

  const getClothingName = (filename: string) => {
    if (!filename || !filename.includes('_')) {
      return filename;
    }

    // 파일명 파싱: 01_sou_099466_497326_front_02top_02t-shirt_man.jpg
    const parts = filename.split('_');
    if (parts.length < 6) {
      return filename;
    }

    const clothingType = parts[5]; // 02t-shirt, 01pants 등
    const gender = parts[6]?.split('.')[0]; // man, woman

    // 의류 타입 매핑
    const typeMap: { [key: string]: string } = {
      't-shirt': '티셔츠',
      'shirt': '셔츠',
      'sweater': '스웨터',
      'knit': '니트',
      'pants': '팬츠',
      'slacks': '슬랙스',
      'top': '상의',
      'bottom': '하의'
    };

    // 성별 매핑
    const genderMap: { [key: string]: string } = {
      'man': '남성용',
      'woman': '여성용'
    };

    // 의류 타입 추출 (02t-shirt에서 t-shirt 부분)
    let cleanType = clothingType;
    if (clothingType.includes('02')) cleanType = clothingType.replace('02', '');
    if (clothingType.includes('01')) cleanType = clothingType.replace('01', '');
    if (clothingType.includes('03')) cleanType = clothingType.replace('03', '');
    if (clothingType.includes('04')) cleanType = clothingType.replace('04', '');

    const typeName = typeMap[cleanType] || cleanType;
    const genderName = genderMap[gender] || '';

    return genderName ? `${genderName} ${typeName}` : typeName;
  };

  const getCategoryIcon = (category: string) => {
    const iconMap: { [key: string]: string } = {
      '상의': '👔',
      '하의': '👖',
      // '아우터': '🧥',
      // '신발': '👟',
      // '악세서리': '⌚',
      // '원피스': '👗',
      '스커트': '👗'
    };
    return iconMap[category] || '👕';
  };

  const handleAddToCloset = async (recommendation?: ClothingRecommendation) => {
    try {
      if (!user) {
        alert('로그인이 필요합니다.');
        return;
      }

      // 현재 추천 또는 전달받은 추천 사용
      const targetRecommendation = recommendation || currentRecommendation;

      if (!targetRecommendation) {
        alert('추천 정보를 찾을 수 없습니다.');
        return;
      }

      // AI 추천의 각 옷을 개별적으로 옷장에 저장
      const savePromises = targetRecommendation.items.map(async (item) => {
        // Base64 이미지를 S3에 업로드하여 URL 받기
        let imageUrl = null;
        if (item.imageBase64) {
          try {
            // Base64를 Blob으로 변환
            const byteCharacters = atob(item.imageBase64);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], { type: 'image/jpeg' });

            // FormData로 S3 업로드 요청
            const formData = new FormData();
            formData.append('image', blob, `ai_recommendation_${Date.now()}.jpg`);

            console.log('AI 추천 아이템 이미지 S3 업로드 시도...');
            const uploadResponse = await api.post('/api/closets/items/temp/image', formData, {
              headers: {
                'Content-Type': 'multipart/form-data'
              }
            });

            imageUrl = uploadResponse.data;
            console.log('S3 업로드 성공:', imageUrl);
          } catch (uploadError) {
            console.warn('이미지 S3 업로드 실패, URL 없이 저장:', uploadError);
          }
        }

        // UserCloset API 형식에 맞게 데이터 변환
        const closetItemData = {
          user: user, // 전체 user 객체 전달
          closetCategory: [
            {
              category_id: item.category === '상의' ? 1 : 2, // 임시로 상의=1, 하의=2
              categoryName: item.category,
              parentCategory: null,
              description: null
            }
          ],
          itemName: getClothingName(item.item), // 파싱된 이름 사용
          brand: "AI 추천",
          color: item.color || "기본색상",
          size: "FREE",
          material: item.material || "기본소재",
          purchaseDate: new Date(),
          itemImageUrl: imageUrl, // S3에 업로드된 URL 또는 null
          notes: "AI 추천",
          isFavorite: false
        };

        // UserCloset API 호출
        console.log('옷장 저장 요청 데이터:', closetItemData);
        const response = await api.post('/api/closets/items', closetItemData);
        console.log('옷장 저장 응답:', response.data);
        return response.data;
      });

      // 모든 아이템 저장 완료까지 대기
      await Promise.all(savePromises);

      alert(`총 ${targetRecommendation.items.length}개 아이템이 내 옷장에 저장되었습니다!`);

      // 모달 닫기
      setShowTryOnModal(false);

    } catch (error: any) {
      console.error('옷장 저장 실패:', error);
      console.error('에러 상세:', error.response?.status, error.response?.data);

      let errorMessage = '옷장 저장에 실패했습니다.';
      if (error.response?.status === 500) {
        errorMessage += ' 서버 오류가 발생했습니다.';
      } else if (error.response?.status === 400) {
        errorMessage += ' 요청 데이터가 올바르지 않습니다.';
      } else if (error.response?.status === 401) {
        errorMessage += ' 로그인이 필요합니다.';
      }

      alert(errorMessage + ' 다시 시도해주세요.');
    }
  };

  return (
    <>
      <style>
        {`
          .modal-container * {
            cursor: default !important;
          }
          .modal-container button {
            cursor: pointer !important;
          }
          .modal-container input {
            cursor: text !important;
          }
        `}
      </style>
      <div
        className="modal-container"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 99999,
          display: "flex",
          pointerEvents: "all",
          cursor: "default",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
          }}
          onClick={onClose}
        />

        <div
          style={{
            position: "relative",
            marginLeft: "auto",
            height: "100%",
            width: "500px",
            backgroundColor: "white",
            boxShadow: "-4px 0 20px rgba(0, 0, 0, 0.15)",
            transform: isOpen ? "translateX(0)" : "translateX(100%)",
            transition: "transform 0.3s ease-out",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            pointerEvents: "all",
            cursor: "default",
          }}
        >
          {/* 헤더 */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "16px",
              borderBottom: "1px solid #e5e7eb",
              backgroundColor: "white",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  backgroundColor: "#ff6b35",
                  borderRadius: "8px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <span
                  style={{ color: "white", fontSize: "14px", fontWeight: "bold" }}
                >
                  👗
                </span>
              </div>
              <div>
                <h2
                  style={{
                    fontSize: "18px",
                    fontWeight: "600",
                    color: "#1f2937",
                    margin: 0,
                  }}
                >
                  AI 옷 추천
                </h2>
                <p style={{ fontSize: "14px", color: "#6b7280", margin: 0 }}>
                  상황에 맞는 완벽한 코디
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              style={{
                padding: "8px",
                backgroundColor: "transparent",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "background-color 0.2s",
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.backgroundColor = "#f3f4f6";
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.backgroundColor = "transparent";
              }}
            >
              <svg
                style={{ width: "20px", height: "20px", color: "#6b7280" }}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* 추천 목록 */}
          <div style={{ flex: 1, overflowY: "auto", padding: "16px" }}>
            {recommendations && recommendations.length > 0 ? (
              recommendations.map((recommendation, index) => (
                <div
                  key={index}
                  style={{
                    backgroundColor: "#f9fafb",
                    borderRadius: "12px",
                    padding: "16px",
                    border: "1px solid #e5e7eb",
                    marginBottom: "24px",
                  }}
                >
                  {/* 제목 + 버튼 */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      marginBottom: "12px",
                      gap: "12px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, minWidth: 0 }}>
                      <span
                        style={{
                          backgroundColor: "#ff6b35",
                          color: "white",
                          fontSize: "12px",
                          fontWeight: "bold",
                          padding: "4px 8px",
                          borderRadius: "20px",
                          flexShrink: 0,
                        }}
                      >
                        {index + 1}
                      </span>
                      <h3
                        style={{
                          fontWeight: "600",
                          color: "#1f2937",
                          fontSize: "14px",
                          margin: 0,
                          lineHeight: "1.3",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {recommendation.title}
                      </h3>
                    </div>

                    {/* 버튼 그룹 */}
                    <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                      <button
                        onClick={async () => {
                          const personFile = await fetchImageAsFile();
                          if (personFile) {
                            setCurrentRecommendation(recommendation); // 현재 추천 저장
                            await handleTryOn(personFile, recommendation);
                          }
                        }}
                        disabled={loading}
                        style={{
                          padding: "6px 10px",
                          backgroundColor: "#3b82f6",
                          color: "white",
                          border: "none",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "11px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {loading ? "합성중" : "미리보기"}
                      </button>
                      {/* 🔥 TryOnModal 단순 호출 */}
                      {showTryOnModal && !tryOnUrl && (
                        <TryOnModal
                          imageUrl=""
                          onClose={() => setShowTryOnModal(false)}
                        />
                      )}
                    </div>
                  </div>

                  <p
                    style={{
                      fontSize: "14px",
                      color: "#6b7280",
                      marginBottom: "16px",
                      lineHeight: "1.5",
                      margin: "0 0 16px 0",
                    }}
                    dangerouslySetInnerHTML={{ __html: processMarkdown(recommendation.description) }}
                  />

                  {/* 아이템 리스트 */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2, 1fr)",
                      gap: "12px",
                      marginBottom: "16px",
                    }}
                  >
                    {recommendation.items.map((item, itemIndex) => (
                      <div
                        key={itemIndex}
                        style={{
                          backgroundColor: "white",
                          borderRadius: "8px",
                          padding: "12px",
                          border: "1px solid #f3f4f6",
                          transition: "border-color 0.2s",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            marginBottom: "8px",
                          }}
                        >
                          <span style={{ fontSize: "18px" }}>
                            {getCategoryIcon(item.category)}
                          </span>
                          <span
                            style={{
                              fontSize: "12px",
                              fontWeight: "500",
                              color: "#6b7280",
                            }}
                          >
                            {item.category}
                          </span>
                        </div>
                        <div
                          style={{
                            aspectRatio: "1",
                            backgroundColor: "#f3f4f6",
                            borderRadius: "8px",
                            marginBottom: "8px",
                            overflow: "hidden",
                          }}
                        >
                          <img
                            src={getItemImage(item.category, item.item, item.imageBase64)}
                            alt={item.item}
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "contain",
                              backgroundColor: "white",
                            }}
                          />
                        </div>
                        <div>
                          <h4
                            style={{
                              fontWeight: "500",
                              fontSize: "14px",
                              color: "#1f2937",
                              marginBottom: "4px",
                              lineHeight: "1.2",
                            }}
                          >
                            {getClothingName(item.item)}
                          </h4>
                          <span style={{ fontSize: "12px", color: "#6b7280" }}>
                            {item.color}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div>
                    <h3
                      style={{
                        fontSize: "15px",
                        fontWeight: "600",
                        color: "#1f2937",
                        marginBottom: "8px",
                      }}
                    >
                      스타일링 팁
                    </h3>
                    <p
                      style={{
                        fontSize: "14px",
                        color: "#374151",
                        marginBottom: "16px",
                        lineHeight: "1.5",
                        margin: "0 0 16px 0",
                      }}
                      dangerouslySetInnerHTML={{ __html: processMarkdown(recommendation.styling_tips) }}
                    />
                    <h3
                      style={{
                        fontSize: "15px",
                        fontWeight: "600",
                        color: "#1f2937",
                        marginBottom: "8px",
                      }}
                    >
                      TPO 적합성
                    </h3>
                    <p
                      style={{
                        fontSize: "14px",
                        color: "#374151",
                        marginBottom: "16px",
                        lineHeight: "1.5",
                        margin: "0 0 16px 0",
                      }}
                      dangerouslySetInnerHTML={{ __html: processMarkdown(recommendation.tpo_reason || '') }}
                    />
                  </div>

                </div>
              ))
            ) : (
              <div style={{ textAlign: "center", padding: "48px 0" }}>
                <h3 style={{ fontSize: "18px", color: "#1f2937" }}>
                  추천 정보 없음
                </h3>
                <p style={{ color: "#6b7280" }}>
                  AI가 추천을 생성하지 못했습니다.
                </p>
              </div>
            )}
          </div>

          {/* 확인 버튼 */}
          <div
            style={{
              borderTop: "1px solid #e5e7eb",
              padding: "16px",
              backgroundColor: "white",
            }}
          >
            <button
              onClick={onClose}
              style={{
                width: "100%",
                backgroundColor: "#ff6b35",
                color: "white",
                fontWeight: "500",
                padding: "12px 16px",
                borderRadius: "8px",
                border: "none",
                cursor: "pointer",
              }}
            >
              확인
            </button>
          </div>
        </div>
      </div>

      {/* 🔥 합성 결과 TryOnModal */}
      {showTryOnModal && tryOnUrl && (
        <TryOnModal
          imageUrl={tryOnUrl}
          onClose={() => setShowTryOnModal(false)}
          onAddToCloset={() => handleAddToCloset()}
          tryOnImageUrl={tryOnUrl}
          recommendation={currentRecommendation}
        />
      )}
    </>
  );
}

export default ClothingRecommendationModal;