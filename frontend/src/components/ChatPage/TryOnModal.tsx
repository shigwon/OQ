import React from "react";

interface TryOnModalProps {
  imageUrl: string;
  onClose: () => void;
}

const TryOnModal: React.FC<TryOnModalProps> = ({ imageUrl, onClose }) => {
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 10000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "rgba(0, 0, 0, 0.6)",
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
          src={imageUrl}
          alt="Try On Result"
          style={{
            maxWidth: "100%",
            borderRadius: "8px",
            border: "1px solid #e5e7eb",
          }}
        />

        {/* 다운로드 버튼 */}
        <div style={{ marginTop: "16px" }}>
          <a
            href={imageUrl}
            download="tryon_result.png"
            style={{
              display: "inline-block",
              padding: "10px 16px",
              backgroundColor: "#3b82f6",
              color: "white",
              borderRadius: "8px",
              textDecoration: "none",
              fontWeight: "500",
            }}
          >
            다운로드
          </a>
        </div>
      </div>
    </div>
  );
};

export default TryOnModal;
