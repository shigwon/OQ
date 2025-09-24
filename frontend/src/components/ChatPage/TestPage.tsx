import React, { useState } from "react";

const TestPage: React.FC = () => {
  const [base64Input, setBase64Input] = useState("");
  const [decodedImage, setDecodedImage] = useState<string | null>(null);

  // 디코딩 후 이미지 URL 만들기
  const handleDecode = () => {
    if (!base64Input) {
      alert("Base64 코드를 입력하세요!");
      return;
    }

    try {
      // data:image/png;base64, ... 이런 prefix가 없으면 직접 붙여줘야 함
      let imageSrc = base64Input.trim();
      if (!imageSrc.startsWith("data:image")) {
        imageSrc = `data:image/png;base64,${imageSrc}`;
      }
      setDecodedImage(imageSrc);
    } catch (err) {
      console.error("디코딩 실패:", err);
      alert("올바른 Base64 코드가 아닙니다.");
    }
  };

  return (
    <div className="p-4">
      <h1>TestPage - Base64 이미지 디코딩</h1>

      {/* Base64 입력란 */}
      <textarea
        value={base64Input}
        onChange={(e) => setBase64Input(e.target.value)}
        placeholder="여기에 Base64 이미지 코드를 붙여넣으세요"
        className="w-full h-40 border p-2"
      />

      <button
        onClick={handleDecode}
        className="mt-2 px-4 py-2 bg-blue-500 text-white rounded"
      >
        디코딩해서 보기
      </button>

      {/* 디코딩 결과 이미지 */}
      {decodedImage && (
        <div className="mt-4">
          <h2>디코딩된 이미지</h2>
          <img src={decodedImage} alt="Decoded" className="border max-w-sm" />
        </div>
      )}
    </div>
  );
};

export default TestPage;
