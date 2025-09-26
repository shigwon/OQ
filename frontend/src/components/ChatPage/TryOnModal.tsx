import React from "react";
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

  const getClothingName = (item: string) => {
    const parts = item.split(' ');
    return parts[0] || item;
  };

  const handleAddToClosetWithTryOn = async () => {
    if (!recommendation) {
      alert('추천 정보를 찾을 수 없습니다.');
      return;
    }

    try {
      // 입어본 사진 URL 직접 사용 (S3 업로드 대신 캐시된 URL 사용)
      let uploadedTryOnImageUrl = tryOnImageUrl; // 캐시된 이미지 URL 직접 사용

      if (tryOnImageUrl) {
        console.log('입어본 사진 URL 사용:', uploadedTryOnImageUrl);

        // 필요시 S3 업로드를 시도하지만, 실패해도 캐시된 URL 사용
        try {
          const response = await fetch(tryOnImageUrl);
          const blob = await response.blob();
          const formData = new FormData();
          formData.append('image', blob, `try_on_${Date.now()}.jpg`);

          const uploadResponse = await api.post('/api/closets/items/temp/image', formData, {
            headers: {
              'Content-Type': 'multipart/form-data'
            }
          });

          // S3 업로드 성공하면 새 URL 사용
          uploadedTryOnImageUrl = uploadResponse.data;
          console.log('입어본 사진 S3 업로드 성공:', uploadedTryOnImageUrl);
        } catch (uploadError) {
          console.warn('입어본 사진 S3 업로드 실패, 캐시된 URL 사용:', uploadError);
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
      const savePromises = recommendation.items.map(async (item) => {
        // Base64 이미지를 S3에 업로드하여 URL 받기
        let itemImageUrl = null;
        if (item.imageBase64) {
          try {
            const byteCharacters = atob(item.imageBase64);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
              byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], { type: 'image/jpeg' });

            const formData = new FormData();
            formData.append('image', blob, `ai_recommendation_${Date.now()}.jpg`);

            const uploadResponse = await api.post('/api/closets/items/temp/image', formData, {
              headers: {
                'Content-Type': 'multipart/form-data'
              }
            });

            itemImageUrl = uploadResponse.data;
          } catch (uploadError) {
            console.warn('아이템 이미지 업로드 실패:', uploadError);
          }
        }

        // UserCloset API 형식에 맞게 데이터 변환 (세트 정보 및 입어본 사진 포함)
        const closetItemData = {
          user: user,
          closetCategory: [
            {
              category_id: item.category === '상의' ? 1 : 2,
              categoryName: item.category,
              parentCategory: null,
              description: null
            }
          ],
          itemName: getClothingName(item.item),
          brand: "AI 추천",
          color: item.color || "기본색상",
          size: "FREE",
          material: item.material || "기본소재",
          purchaseDate: new Date(),
          itemImageUrl: itemImageUrl,
          tryOnImageUrl: uploadedTryOnImageUrl, // 모든 아이템에 동일한 입어본 사진 저장
          notes: `${setName} - ${item.category}`, // 세트 정보와 카테고리 정보 포함
          isFavorite: false,
          setId: setId, // 세트 식별자 추가
          setName: setName // 세트 이름 추가
        };

        // 디버깅용: 전송할 데이터 로그
        console.log('=== 옷장 저장 요청 데이터 ===');
        console.log('setId:', setId);
        console.log('setName:', setName);
        console.log('tryOnImageUrl:', uploadedTryOnImageUrl);
        console.log('전체 데이터:', JSON.stringify(closetItemData, null, 2));

        const response = await api.post('/api/closets/items', closetItemData);
        return response.data;
      });

      await Promise.all(savePromises);

      alert(`${setName}이 입어본 사진과 함께 내 옷장에 저장되었습니다!`);
      onClose();

    } catch (error: any) {
      console.error('옷장 저장 실패:', error);
      alert('옷장 저장에 실패했습니다. 다시 시도해주세요.');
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
        onClick={onClose}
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
          onClick={onClose}
          style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            background: "transparent",
            border: "none",
            cursor: "pointer",
            fontSize: "20px",
            color: "#6b7280",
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
            style={{
              display: "inline-block",
              padding: "10px 16px",
              backgroundColor: "#10b981", // 초록색
              color: "white",
              borderRadius: "8px",
              border: "none",
              fontWeight: "500",
              cursor: "pointer",
            }}
          >
            👔 {recommendation && tryOnImageUrl ? '입어본 사진과 함께 옷장에 저장' : '내 옷장'}
          </button>
        </div>
      </div>
    </div>
    </>
  );
};

export default TryOnModal;