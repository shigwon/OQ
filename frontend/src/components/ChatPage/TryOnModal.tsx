import React, { useState } from "react";
import result from '../../assets/samples/result.png';
import useUserStore from '../../stores/authStore';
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

interface TryOnModalProps {
  imageUrl: string;
  onClose: () => void;
  onAddToCloset?: () => void;
  tryOnImageUrl?: string;
  recommendation?: ClothingRecommendation | null;
}

const TryOnModal: React.FC<TryOnModalProps> = ({ imageUrl, onClose, onAddToCloset, tryOnImageUrl, recommendation }) => {
  const user = useUserStore((state) => state.user);
  const [isSaving, setIsSaving] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);

  const getClothingName = (item: string) => {
    const parts = item.split(' ');
    return parts[0] || item;
  };

  // 입어본 사진 전용 압축 함수
  const compressTryOnImage = async (imageUrl: string): Promise<Blob> => {
    const response = await fetch(imageUrl);
    const blob = await response.blob();

    // 이미 작은 파일이면 그대로 반환
    if (blob.size < 1024 * 1024) { // 1MB 미만
      return blob;
    }

    return new Promise((resolve) => {
      const img = new Image();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');

      img.onload = () => {
        // 입어본 사진은 최대 600x800으로 제한 (세로가 긴 비율 고려)
        const maxWidth = 600;
        const maxHeight = 800;
        let { width, height } = img;

        const widthRatio = maxWidth / width;
        const heightRatio = maxHeight / height;
        const ratio = Math.min(widthRatio, heightRatio, 1); // 1을 넘지 않도록

        width *= ratio;
        height *= ratio;

        canvas.width = width;
        canvas.height = height;

        ctx?.drawImage(img, 0, 0, width, height);

        // 압축 품질 0.7로 설정 (입어본 사진은 품질이 중요)
        canvas.toBlob((compressedBlob) => {
          resolve(compressedBlob!);
        }, 'image/jpeg', 0.7);
      };

      img.src = URL.createObjectURL(blob);
    });
  };

  const handleAddToClosetWithTryOn = async () => {
    if (!recommendation) {
      return;
    }

    if (isSaving) {
      return; // 이미 저장 중이면 중복 실행 방지
    }

    setIsSaving(true); // 저장 시작

    try {
      // 입어본 사진 URL 직접 사용 (S3 업로드 대신 캐시된 URL 사용)
      let uploadedTryOnImageUrl = tryOnImageUrl; // 캐시된 이미지 URL 직접 사용

      if (tryOnImageUrl) {
        // 입어본 사진 압축 후 S3 업로드
        try {
          const compressedBlob = await compressTryOnImage(tryOnImageUrl);
          const formData = new FormData();
          // 파일명을 더 간단하게 생성 (길이 문제 해결)
          const shortFileName = `try_${Date.now().toString().slice(-8)}.jpg`;
          formData.append('image', compressedBlob, shortFileName);

          const uploadResponse = await api.post('/api/closets/items/temp/image', formData, {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          });

          // S3 업로드 성공하면 새 URL 사용
          uploadedTryOnImageUrl = uploadResponse.data;
        } catch (uploadError) {
          // 업로드 실패해도 캐시된 URL 그대로 사용
        }
      }

      // 세트 정보 생성 (상의 + 하의 + 입어본 사진)
      const topItem = recommendation.items.find(item => item.category === '상의');
      const bottomItem = recommendation.items.find(item => item.category === '하의' || item.category === '스커트');

      // 세트 이름 생성
      const setName = `${recommendation.title} 세트`;
      const setId = `set_${Date.now()}`;

      // AI 추천의 각 옷을 개별적으로 옷장에 저장하되, setId로 연결
      // 순차적으로 처리하여 서버 부하 방지
      const itemImageUrls: { category: string; url: string | null }[] = [];

      for (const item of recommendation.items) {
        // Base64 이미지를 S3에 업로드하여 URL 받기
        let itemImageUrl = null;
        if (item.imageBase64) {
          try {
            // Base64를 Blob으로 변환 및 압축
            const base64Data = item.imageBase64.replace(/^data:image\/[a-z]+;base64,/, '');

            let finalBlob;

            // Base64 크기가 50KB 이상이면 압축 (더 적극적인 압축)
            if (base64Data.length > 50000) {

              // Canvas를 사용하여 이미지 압축
              const img = new Image();
              const canvas = document.createElement('canvas');
              const ctx = canvas.getContext('2d');

              const compressedBlob = await new Promise<Blob>((resolve) => {
                img.onload = () => {
                  // 최대 크기 제한 (400x400으로 더 작게)
                  const maxSize = 400;
                  let { width, height } = img;

                  if (width > maxSize || height > maxSize) {
                    const ratio = Math.min(maxSize / width, maxSize / height);
                    width *= ratio;
                    height *= ratio;
                  }

                  canvas.width = width;
                  canvas.height = height;

                  ctx?.drawImage(img, 0, 0, width, height);

                  // 압축 품질 0.5로 더 강하게 압축
                  canvas.toBlob((blob) => {
                    resolve(blob!);
                  }, 'image/jpeg', 0.5);
                };
                img.src = `data:image/jpeg;base64,${base64Data}`;
              });

              finalBlob = compressedBlob;
            } else {
              // 압축 불필요, 기존 방식 사용
              const byteCharacters = atob(base64Data);
              const byteNumbers = new Array(byteCharacters.length);
              for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
              }
              const byteArray = new Uint8Array(byteNumbers);
              finalBlob = new Blob([byteArray], { type: 'image/jpeg' });
            }

            const blob = finalBlob;

            const formData = new FormData();
            // 더 간단한 파일명 생성 (길이 문제 해결)
            const shortTimestamp = Date.now().toString().slice(-8);
            const shortRandom = Math.random().toString(36).substr(2, 4);
            const fileName = `ai_${shortTimestamp}_${shortRandom}.jpg`;
            formData.append('image', blob, fileName);


            const uploadResponse = await api.post('/api/closets/items/temp/image', formData, {
              headers: {
                'Content-Type': 'multipart/form-data'
              }
            });

            itemImageUrl = uploadResponse.data;

            // 서버 부하 방지를 위해 잠시 대기
            await new Promise(resolve => setTimeout(resolve, 500));
          } catch (uploadError) {
            // 업로드 실패해도 계속 진행 (itemImageUrl은 null로 유지)
          }
        }
        itemImageUrls.push({ category: item.category, url: itemImageUrl });
      }

      // 이제 각 아이템을 순차적으로 저장
      const savePromises = recommendation.items.map(async (item, index) => {
        const itemImageUrl = itemImageUrls[index]?.url;

        // 이미지 업로드 실패 시 처리
        let finalImageUrl = itemImageUrl;
        if (!itemImageUrl && item.imageBase64) {
          // Base64 크기가 너무 크면 null로 저장 (DB 에러 방지)
          const base64Data = item.imageBase64.replace(/^data:image\/[a-z]+;base64,/, '');
          if (base64Data.length > 200000) { // 200KB 제한
            finalImageUrl = null;
          } else {
            finalImageUrl = `data:image/jpeg;base64,${item.imageBase64}`;
          }
        }

        // UserCloset API 형식에 맞게 데이터 변환 (세트 정보 및 입어본 사진 포함)
        const closetItemData = {
          user: user,
          categoryName: item.category,
          itemName: getClothingName(item.item),
          brand: "AI 추천",
          color: item.color || "기본색상",
          size: "FREE",
          material: item.material || "기본소재",
          purchaseDate: new Date(),
          itemImageUrl: finalImageUrl,
          tryOnImageUrl: uploadedTryOnImageUrl, // 모든 아이템에 동일한 입어본 사진 저장
          notes: `${setName} - ${item.category}`, // 세트 정보와 카테고리 정보 포함
          isFavorite: false,
          setId: setId, // 세트 식별자 추가
          setName: setName // 세트 이름 추가
        };


        try {
          const response = await api.post('/api/closets/items', closetItemData);
          return response.data;
        } catch (saveError) {
          throw saveError; // 에러를 다시 던져서 Promise.all에서 감지하도록 함
        }
      });

      // Promise.allSettled를 사용하여 일부 실패해도 성공한 것들은 저장되도록 함
      const results = await Promise.allSettled(savePromises);

      const successfulSaves = results.filter(result => result.status === 'fulfilled').length;
      const failedSaves = results.filter(result => result.status === 'rejected').length;

      if (successfulSaves > 0) {
        // 성공적으로 저장됨
        setIsSaving(false);
        setIsCompleted(true);

        // 1.5초 후 모달 닫기
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        // 저장 실패
        alert('저장에 실패했습니다. 다시 시도해주세요.');
        setIsSaving(false); // 저장 실패 시 로딩 해제
        return;
      }

    } catch (error: any) {
      // 에러 발생
      setIsSaving(false);
    }
  };
  return (
    <>
      <style>
        {`
          .tryon-modal-container * {
            cursor: default !important;
          }
          .tryon-modal-container button {
            cursor: pointer !important;
          }
        `}
      </style>
      <div
        className="tryon-modal-container"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 999999,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "rgba(0, 0, 0, 0.6)",
          pointerEvents: "all",
          cursor: "default",
        }}
        onClick={isSaving || isCompleted ? undefined : onClose}
      >
      {/* 내부 컨테이너 */}
      <div
        style={{
          backgroundColor: "white",
          borderRadius: "12px",
          padding: "20px",
          maxWidth: "500px",
          width: "90%",
          textAlign: "center",
          position: "relative",
          cursor: "default",
        }}
        onClick={(e) => e.stopPropagation()} // 모달 내부 클릭 시 닫히지 않게
      >
        {/* 닫기 버튼 */}
        <button
          onClick={isSaving || isCompleted ? undefined : onClose}
          disabled={isSaving || isCompleted}
          style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            background: "transparent",
            border: "none",
            cursor: (isSaving || isCompleted) ? "not-allowed" : "pointer",
            fontSize: "20px",
            color: (isSaving || isCompleted) ? "#d1d5db" : "#6b7280",
            opacity: (isSaving || isCompleted) ? 0.5 : 1,
          }}
        >
          ✕
        </button>

        <h2 style={{ fontSize: "18px", fontWeight: "600", marginBottom: "16px" }}>
          합성 결과
        </h2>

        {/* 합성 이미지 */}
        <img
          src={imageUrl ? imageUrl : result}
          alt="Try On Result"
          style={{
            display: "block",      // 블록 요소로
            margin: "0 auto",      // 좌우 가운데 정렬
            maxWidth: "100%",
            maxHeight: "70vh",     // 화면 세로의 70%까지만 표시
            objectFit: "contain",  // 잘리지 않고 비율 맞춰 축소
            borderRadius: "8px",
          }}
        />

        {/* 내 옷장 버튼 */}
        <div style={{ marginTop: "16px" }}>
          <button
            onClick={recommendation && tryOnImageUrl ? handleAddToClosetWithTryOn : onAddToCloset}
            disabled={isSaving || isCompleted}
            style={{
              display: "inline-block",
              padding: "10px 16px",
              backgroundColor: isCompleted ? "#059669" : isSaving ? "#9ca3af" : "#10b981", // 완료: 진한 초록, 로딩: 회색, 기본: 초록
              color: "white",
              borderRadius: "8px",
              border: "none",
              fontWeight: "500",
              cursor: (isSaving || isCompleted) ? "not-allowed" : "pointer",
              opacity: isSaving ? 0.7 : 1,
              transition: "all 0.3s ease",
              transform: isCompleted ? "scale(1.02)" : "scale(1)",
            }}
          >
            {isCompleted ? (
              <>
                <span style={{ marginRight: "8px" }}>✅</span>
                저장완료!
              </>
            ) : isSaving ? (
              <>
                <span style={{ marginRight: "8px" }}>⏳</span>
                저장중...
              </>
            ) : (
              <>
                👔 {recommendation && tryOnImageUrl ? '입어본 사진과 함께 옷장에 저장' : '내 옷장'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
    </>
  );
};

export default TryOnModal;