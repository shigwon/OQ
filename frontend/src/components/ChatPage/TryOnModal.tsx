import React from "react";
import result from '../../assets/samples/result.png';

interface TryOnModalProps {
  imageUrl: string;
  onClose: () => void;
  onAddToCloset?: () => void; // 내 옷장 추가 핸들러 (옵션)
}

const TryOnModal: React.FC<TryOnModalProps> = ({ imageUrl, onClose, onAddToCloset }) => {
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
            onClick={onAddToCloset}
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
            👔 내 옷장
          </button>
        </div>
      </div>
    </div>
    </>
  );
};

export default TryOnModal;