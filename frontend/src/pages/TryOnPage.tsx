import React, { useState } from "react";

const TryOnPage: React.FC = () => {
  const [personImg, setPersonImg] = useState<File | null>(null);
  const [topImg, setTopImg] = useState<File | null>(null);
  const [bottomImg, setBottomImg] = useState<File | null>(null);

  const [taskId, setTaskId] = useState<string>(""); // task_id 저장
  const [inputTaskId, setInputTaskId] = useState<string>(""); // 입력창 task_id
  const [resultImg, setResultImg] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);

  const API_URL =
    "https://www.ailabapi.com/api/portrait/editing/try-on-clothes-pro";
  const RESULT_URL =
    "https://www.ailabapi.com/api/common/query-async-task-result";
  const API_KEY = "YEm7PrJOfa4BQ0qifUCAv9orIuqc4scxN0WphbulPSnOmZBVl5wD2ytWezyRk8Hs"; // 실제 API 키 넣기


  // 이미지 파일을 표준 PNG로 변환하는 함수
  const convertToPng = (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);

      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const newFile = new File([blob], "converted.png", {
                type: "image/png",
              });
              resolve(newFile);
            } else {
              reject(new Error("PNG 변환 실패"));
            }
          },
          "image/png",
          1.0
        );
      };

      img.onerror = () => reject(new Error("이미지 로드 실패"));
    });
  };

  // API 요청 → task_id 받기
  const handleSubmit = async () => {
    if (!personImg || !topImg) {
      alert("사람 사진과 상의 이미지는 필수입니다.");
      return;
    }

    const formData = new FormData();
    formData.append("task_type", "async");
    formData.append("person_image", personImg, "person.jpg");
    formData.append("top_garment", topImg, topImg.name);
    if (bottomImg) {
      formData.append("bottom_garment", bottomImg, bottomImg.name);
    }
    formData.append("resolution", "-1");
    formData.append("restore_face", "true");

    try {
      setLoading(true);
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "ailabapi-api-key": API_KEY },
        body: formData,
      });

      const data = await res.json();
      console.log("합성 요청 응답:", data);

      if (data.task_id) {
        setTaskId(data.task_id); // task_id 화면에 보여주기
      } else {
        alert("task_id를 받지 못했습니다.");
      }
    } catch (err) {
      console.error(err);
      alert("API 호출 실패");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckResult = async () => {
    if (!inputTaskId) {
      alert("task_id를 입력하세요.");
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(
        `https://www.ailabapi.com/api/common/query-async-task-result?task_id=${encodeURIComponent(
          inputTaskId
        )}`,
        {
          method: "GET",
          headers: {
            "ailabapi-api-key": API_KEY,
          },
        }
      );

      if (!res.ok) {
        console.error("조회 실패:", res.status);
        alert("조회 실패: " + res.status);
        return;
      }

      const data = await res.json();
      console.log("조회 결과:", data);

      if (data.task_status === 2 && data.output?.image_url) {
        setResultImg(data.output.image_url);
      } else if (data.task_status === 0 || data.task_status === 1) {
        alert("아직 처리 중입니다. 잠시 후 다시 시도하세요.");
      } else {
        alert("결과를 가져올 수 없습니다.");
      }
    } catch (err) {
      console.error(err);
      alert("결과 조회 실패");
    } finally {
      setLoading(false);
    }
  };

  const downloadAsPng = async (url: string, filename = "tryon_result.png") => {
    const response = await fetch(url);
    const blob = await response.blob();
    const img = await createImageBitmap(blob);

    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;

    const ctx = canvas.getContext("2d");
    ctx?.drawImage(img, 0, 0);

    canvas.toBlob((pngBlob) => {
      if (pngBlob) {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(pngBlob);
        link.download = filename;
        link.click();
      }
    }, "image/png");
  };

  return (
    <div className="p-6">
      <h1 className="text-xl font-bold mb-4">AI 의상 합성</h1>

      {/* 1. 업로드 & 합성 요청 */}
      <div className="space-y-4 mb-6">
        <div>
          <label>사람 사진:</label>
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.bmp"
            onChange={(e) => setPersonImg(e.target.files?.[0] || null)}
          />
        </div>

        <div>
          <label>상의:</label>
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.bmp"
            onChange={async (e) => {
              const file = e.target.files?.[0] || null;
              if (file) {
                try {
                  const converted = await convertToPng(file);
                  setTopImg(converted);
                  console.log("상의 변환 완료:", converted);
                } catch (err) {
                  console.error("상의 변환 실패:", err);
                  setTopImg(file);
                }
              }
            }}
          />
        </div>

        <div>
          <label>하의 (선택):</label>
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.bmp"
            onChange={async (e) => {
              const file = e.target.files?.[0] || null;
              if (file) {
                try {
                  const converted = await convertToPng(file);
                  setBottomImg(converted);
                  console.log("하의 변환 완료:", converted);
                } catch (err) {
                  console.error("하의 변환 실패:", err);
                  setBottomImg(file);
                }
              }
            }}
          />
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="px-4 py-2 bg-blue-500 text-white rounded"
        >
          {loading ? "요청 중..." : "합성 요청"}
        </button>
      </div>

      {/* 2. 서버에서 받은 task_id 표시 */}
      {taskId && (
        <div className="mb-6">
          <p className="font-medium">서버에서 받은 task_id:</p>
          <p className="text-sm text-gray-700 break-all">{taskId}</p>
        </div>
      )}

      {/* 3. task_id 입력창 + 결과 조회 */}
      <div className="mb-6">
        <label>task_id 입력:</label>
        <input
          type="text"
          value={inputTaskId}
          onChange={(e) => setInputTaskId(e.target.value)}
          className="border px-2 py-1 rounded w-full mt-1"
        />
        <button
          onClick={handleCheckResult}
          disabled={loading}
          className="px-4 py-2 bg-green-500 text-white rounded mt-2"
        >
          {loading ? "조회 중..." : "결과 조회"}
        </button>
      </div>

      {/* 4. 결과 이미지 표시 */}
      {resultImg && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold">결과 이미지</h2>
          <img
            src={resultImg}
            alt="합성 결과"
            className="mt-2 border rounded max-w-xs"
          />
          <div className="mt-2">
            <button
              onClick={() => downloadAsPng(resultImg)}
              className="px-4 py-2 bg-green-600 text-white rounded inline-block"
            >
              PNG로 다운로드
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default TryOnPage;