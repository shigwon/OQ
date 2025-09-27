import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

/**
 * SelectModel 페이지 컴포넌트
 * 베이지색 배경에 하얀색 컨테이너
 */
const SelectModel = () => {
  // 파일 업로드를 위한 ref
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const BASE_URL = import.meta.env.VITE_API_BASE_URL;
  
  // 상태 관리
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [useModelPhoto, setUseModelPhoto] = useState<boolean>(false);
  const [showModal, setShowModal] = useState<boolean>(false);

  // 재사용 가능한 스타일 클래스
  const cardHoverEffect = "hover:shadow-2xl hover:-translate-y-3 hover:scale-105 transition-all duration-300";
  const buttonHoverEffect = "hover:bg-amber-50 hover:text-green-950  hover:scale-105 transition-all duration-1000 cursor-pointer";
  
  // 내 사진 사용 카드 클릭 핸들러
  const handleMyPhotoClick = () => {
    fileInputRef.current?.click();
  };
  
  // 파일 선택 핸들러
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUseModelPhoto(false); // 내 사진 사용 시 모델 사진 사용 해제
      console.log("선택된 파일:", file.name);

      try {
        const formData = new FormData();
        formData.append("file", file);

        const token = localStorage.getItem("accessToken"); // JWT 토큰 가져오기

        const res = await axios.post(
          `${BASE_URL}/api/images/model-image`,
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
              Authorization: token ? `Bearer ${token}` : "",
            },
          }
        );

        console.log("업로드 성공:", res.data);
        // TODO: res.data.imageUrl 등을 상태에 저장하거나 DB에 반영
      } catch (err: any) {
        console.error("업로드 실패:", err);
        alert("이미지 업로드에 실패했습니다. 다시 시도해주세요.");
      }
    }
  };
  
  // 모델 사용 카드 클릭 핸들러
  const handleModelUseClick = () => {
    setShowModal(true);
  };

  // 모달 확인 핸들러
  const handleConfirmModel = async () => {
    setUseModelPhoto(true);
    setSelectedFile(null); // 내 사진 해제
    setShowModal(false);
    console.log("모델 사진 사용:", true);

    try {
      const token = localStorage.getItem("accessToken");

      // 👉 TODO: 실제 UI에서 성별 선택값을 받아와야 함
      const gender = "Male"; // 또는 "Female"

      const res = await axios.post(
        `${BASE_URL}/api/images/model-choice`,
        { gender },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: token ? `Bearer ${token}` : "",
          },
        }
      );

      console.log("모델 사용 저장 성공:", res.data);
      // TODO: res.data.status === 'ok' 같은 값으로 상태 업데이트 가능
    } catch (err: any) {
      console.error("모델 사용 저장 실패:", err);
      alert("모델 사용 설정에 실패했습니다. 다시 시도해주세요.");
    }
  };

  // 모달 취소 핸들러
  const handleCancelModel = () => {
    setShowModal(false);
  };

  // 모달이 뜬 상태에서는 뒷 화면 스크롤 방지
  useEffect(() => {
    if (showModal) {
      // 모달이 뜨면 body의 overflow를 hidden으로 설정
      document.body.style.overflow = 'hidden';
    } else {
      // 모달이 사라지면 body의 overflow를 다시 auto로 설정
      document.body.style.overflow = 'auto';
    }
    
    // 컴포넌트 언마운트 시에도 overflow 복원
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [showModal]);

  // 모달 내부를 눌렀을 때 모달이 꺼지는 것을 방지
  const preventOffModal = (event: React.MouseEvent) => {
    event.stopPropagation();
  };

  // 모델 사용 취소 핸들러
  const handleCancelModelUse = () => {
    setUseModelPhoto(false);
    console.log('모델 사진 사용 취소');
    // TODO: 추후 DB 연동 시 useModelPhoto 상태를 서버에 저장
  };

  // Dress Up 버튼 클릭 핸들러
  const handleDressUpClick = () => {
    navigate('/main');
  };

  return (
    <div className="min-h-screen p-5 " style={{ backgroundColor: '#023534' }} >
      <div className="border-2 border-amber-50 min-h-screen rounded-2xl drop-shadow-2xl mx-auto p-8 w-full max-w-6xl flex flex-col justify-center items-center">
        {/* 하얀색 컨테이너 내용 */}
        <h1 className="text-2xl font-bold text-center text-amber-50 ">모델 선택</h1>
        
        {/* 숨겨진 파일 입력 */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          style={{ display: 'none' }}
        />
        
        {/* 카드 2개를 묶는 div - 컨테이너 하단에서 150px 위 */}
        <div className="mt-auto flex gap-8 justify-center items-start">
          {/* 내 사진 사용 카드 */}
          <div 
            className={  `border-2 border-amber-50  rounded-2xl shadow-lg p-16 w-96 text-center border-1 border-gray-200 cursor-pointer flex-shrink-0 ${cardHoverEffect} ${
              selectedFile ? 'ring-2 ring-blue-500' : ''
            }`} style={{ backgroundColor: '#023534' }}
            onClick={handleMyPhotoClick}
          >
            <div className="w-16 h-16 bg-green-950 border-2 border-amber-50 rounded-full mx-auto mb-4 flex items-center justify-center">
              {/* <div className="w-8 h-8 bg-amber-50 rounded-full"></div> */}
            </div>
            <h3 className="text-lg text-amber-50 font-semibold mb-3">내 사진 사용</h3>
            <p className="text-sm text-amber-50 opacity-70 leading-relaxed">
              본인의 사진을 업로드하여<br />
              개인화된 스타일링을 받아보세요
            </p>
            {selectedFile && (
              <p className="text-xs text-blue-600 mt-2">
                선택된 파일: {selectedFile.name}
              </p>
            )}
          </div>

          {/* 모델 사용 카드 */}
          <div 
            className={`rounded-2xl shadow-lg p-16 w-96 text-center  cursor-pointer flex-shrink-0 ${
              useModelPhoto 
                ? 'bg-amber-50' 
                :  `bg-[#023534] border-2 border-amber-50 ${cardHoverEffect}`
            }`}
            onClick={!useModelPhoto ? handleModelUseClick : undefined}
          >
            <div className={`w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center ${
              useModelPhoto ? 'bg-[#023534]' : 'bg-amber-50'
            }`}>
              <div className={`w-8 h-8 rounded-lg ${
                useModelPhoto ? 'bg-amber-50' : 'bg-[#023534]'
              }`}></div>
            </div>
            <h3 className={`text-lg font-semibold mb-3 ${
              useModelPhoto ? 'text-[#023534]' : 'text-amber-50'
            }`}>모델 사용</h3>
            <p className={`text-sm leading-relaxed ${
              useModelPhoto ? 'text-[#023534] opacity-80' : 'text-amber-50 opacity-70'
            }`}>
              다양한 AI 모델을 통해<br />
              스타일을 확인해 보세요!
            </p>
          </div>
        </div>

        {/* 취소하기 버튼 - 모델 선택 시에만 표시 */}
        {useModelPhoto && (
          <div className="mt-4 ml-104">
            <button 
              onClick={handleCancelModelUse}
              className={`bg-[#023534] border-2 border-amber-50 text-amber-50 px-4 py-2 rounded-lg font-medium cursor-pointer ${buttonHoverEffect}`}
            >
              취소하기
            </button>
          </div>
        )}

        {/* Dress Up 버튼 - 컨테이너 하단에서 50px 위 */}
        <div className="mt-auto mb-[50px]">
          <button 
            onClick={handleDressUpClick}
            className={`border-2 border-amber-50 text-amber-50 px-8 py-3 rounded-lg font-medium cursor-pointer ${buttonHoverEffect}`}
          >
            Dress Up
          </button>
        </div>
      </div>

      {/* 확인 모달 */}
      {showModal && (
        <div
          id="모달 외부"
          onClick={handleCancelModel}
          className="fixed inset-0 flex justify-center items-center w-full h-full bg-gray-500/50 z-50"
        >
          <div
            id="모달"
            onClick={preventOffModal}
            className="bg-white w-1/2 rounded-md p-5 max-w-md mx-4 shadow-2xl"
          >
            <div className="text-black-400 text-center font-bold mb-4">
              정말 모델 사진으로 사용하시겠습니까?
            </div>
            <div className="text-black flex gap-4 justify-center">
              <button
                onClick={handleConfirmModel}
                className={`px-6 py-3 bg-gray-500 text-white rounded-lg font-medium cursor-pointer hover:scale-105 ${buttonHoverEffect}`}
              >
                예
              </button>
              <button
                onClick={handleCancelModel}
                className={`px-6 py-3 bg-gray-500 text-white rounded-lg font-medium cursor-pointer hover:scale-105 ${buttonHoverEffect}`}
              >
                아니오
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SelectModel;