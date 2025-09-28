import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Header from '../components/layout/Header';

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
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    handleResize();
    window.addEventListener('resize', handleResize, { passive: true });
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // 재사용 가능한 스타일 클래스
  const cardHoverEffect = "hover:shadow-2xl hover:-translate-y-3 hover:scale-105 transition-all duration-300";
  const buttonHoverEffect = "hover:bg-amber-50 hover:text-green-950 hover:scale-105 transition-all duration-1000 cursor-pointer";
  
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
      } catch (err: unknown) {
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
    } catch (err: unknown) {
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

  const backButtonStyle = {
    position: 'fixed' as const,
    top: isMobile ? '16px' : '20px',
    left: isMobile ? '16px' : '20px',
    width: isMobile ? '32px' : '40px',
    height: isMobile ? '32px' : '40px',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    borderRadius: '18%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: isMobile ? '18px' : '20px',
    fontFamily: 'Helvetica, sans-serif',
    color: '#ffffff',
    cursor: 'pointer',
    zIndex: 1000,
    transition: 'all 0.2s ease',
    backdropFilter: 'blur(10px)'
  };

  return (
    <div className="min-h-screen p-5" style={{ backgroundColor: '#023534' }}>
      
      {/* 뒤로가기 버튼 */}
      <button
        onClick={() => navigate('/survey')}
        className="mobile-back-button"
        style={backButtonStyle}
        onMouseOver={(e) => {
          (e.target as HTMLElement).style.backgroundColor = 'rgba(255, 255, 255, 0.2)';
          (e.target as HTMLElement).style.borderColor = 'rgba(255, 255, 255, 0.3)';
        }}
        onMouseOut={(e) => {
          (e.target as HTMLElement).style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
          (e.target as HTMLElement).style.borderColor = 'rgba(255, 255, 255, 0.2)';
        }}
      >
        ←
      </button>
      
      <div
        className="border-2 border-amber-50 rounded-2xl drop-shadow-2xl mx-auto flex flex-col items-center"
        style={{
          minHeight: isMobile ? '100vh' : '100vh',
          padding: isMobile ? '48px 16px 40px 16px' : '120px 48px 60px 48px',
          maxWidth: isMobile ? '100%' : '960px'
        }}
      >
        <h1
          className="text-amber-50 font-bold text-center"
          style={{ 
            fontSize: isMobile ? '20px' : '24px', 
            marginBottom: isMobile ? '24px' : '32px',
            fontFamily: 'YeogiOttaeJalnanGothic, sans-serif'
          }}
        >
          모델 선택
        </h1>
        
        {/* 숨겨진 파일 입력 */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          style={{ display: 'none' }}
        />
        
        {/* 카드 2개를 묶는 div - 컨테이너 하단에서 150px 위 */}
        <div
          className="flex justify-center items-start"
          style={{
            gap: isMobile ? '24px' : '32px',
            flexDirection: isMobile ? 'column' : 'row',
            width: '100%',
            maxWidth: isMobile ? '100%' : '720px'
          }}
        >
          {/* 내 사진 사용 카드 */}
          <div 
            className={`border-2 border-amber-50 rounded-2xl shadow-lg text-center border-1 border-gray-200 cursor-pointer ${cardHoverEffect} ${
              selectedFile ? 'ring-2 ring-blue-500' : ''
            }`}
            style={{
              backgroundColor: '#023534',
              padding: isMobile ? '24px' : '64px',
              width: isMobile ? '100%' : '320px',
              minHeight: isMobile ? '240px' : '280px'
            }}
            onClick={handleMyPhotoClick}
          >
            <div
              className="bg-green-950 border-2 border-amber-50 rounded-full mx-auto mb-4 flex items-center justify-center"
              style={{ width: isMobile ? '48px' : '64px', height: isMobile ? '48px' : '64px' }}
            >
              {/* <div className="w-8 h-8 bg-amber-50 rounded-full"></div> */}
            </div>
            <h3
              className="text-amber-50 font-semibold mb-3"
              style={{ 
                fontSize: isMobile ? '16px' : '18px',
                fontFamily: 'Escoredream, sans-serif'
              }}
            >
              내 사진 사용
            </h3>
            <p
              className="text-amber-50 opacity-70 leading-relaxed"
              style={{ 
                fontSize: isMobile ? '13px' : '14px',
                fontFamily: 'Inter-Medium, sans-serif'
              }}
            >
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
            className={`rounded-2xl shadow-lg text-center cursor-pointer ${
              useModelPhoto 
                ? 'bg-amber-50' 
                :  `bg-[#023534] border-2 border-amber-50 ${cardHoverEffect}`
            }`}
            style={{
              padding: isMobile ? '24px' : '64px',
              width: isMobile ? '100%' : '320px',
              minHeight: isMobile ? '240px' : '280px'
            }}
            onClick={!useModelPhoto ? handleModelUseClick : undefined}
          >
            <div
              className={`rounded-full mx-auto mb-4 flex items-center justify-center ${
                useModelPhoto ? 'bg-[#023534]' : 'bg-amber-50'
              }`}
              style={{ width: isMobile ? '48px' : '64px', height: isMobile ? '48px' : '64px' }}
            >
              <div
                className={`rounded-lg ${
                  useModelPhoto ? 'bg-amber-50' : 'bg-[#023534]'
                }`}
                style={{ width: isMobile ? '28px' : '32px', height: isMobile ? '28px' : '32px' }}
              />
            </div>
            <h3
              className={`font-semibold mb-3 ${
                useModelPhoto ? 'text-[#023534]' : 'text-amber-50'
              }`}
              style={{ 
                fontSize: isMobile ? '16px' : '18px',
                fontFamily: 'Escoredream, sans-serif'
              }}
            >
              모델 사용
            </h3>
            <p
              className={`leading-relaxed ${
                useModelPhoto ? 'text-[#023534] opacity-80' : 'text-amber-50 opacity-70'
              }`}
              style={{ 
                fontSize: isMobile ? '13px' : '14px',
                fontFamily: 'Inter-Medium, sans-serif'
              }}
            >
              다양한 AI 모델을 통해<br />
              스타일을 확인해 보세요!
            </p>
          </div>
        </div>

        {/* 취소하기 버튼 - 모델 선택 시에만 표시 */}
        {useModelPhoto && (
          <div style={{ marginTop: '16px' }}>
            <button 
              onClick={handleCancelModelUse}
              className={`bg-[#023534] border-2 border-amber-50 text-amber-50 rounded-lg font-medium cursor-pointer ${buttonHoverEffect}`}
              style={{ 
                padding: isMobile ? '8px 16px' : '10px 20px', 
                fontSize: isMobile ? '14px' : '16px',
                fontFamily: 'Helvetica, sans-serif'
              }}
            >
              취소하기
            </button>
          </div>
        )}

        {/* Dress Up 버튼 - 컨테이너 하단에서 50px 위 */}
        <div style={{ marginTop: isMobile ? '40px' : 'auto', marginBottom: isMobile ? '32px' : '50px' ,}}>
          <button 
            onClick={handleDressUpClick}
            className={`border-2 border-amber-50 text-amber-50 rounded-lg font-medium cursor-pointer ${buttonHoverEffect}`}
            style={{ 
              padding: isMobile ? '10px 20px' : '12px 32px', 
              fontSize: isMobile ? '15px' : '16px',
              fontFamily: 'Escoredream, sans-serif'
            }}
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
            <div className="text-black-400 text-center font-bold mb-4" style={{ fontFamily: 'Escoredream, sans-serif' }}>
              정말 모델 사진으로 사용하시겠습니까?
            </div>
            <div className="text-black flex gap-4 justify-center">
              <button
                onClick={handleConfirmModel}
                className={`px-6 py-3 bg-gray-500 text-white rounded-lg font-medium cursor-pointer hover:scale-105 ${buttonHoverEffect}`}
                style={{ fontFamily: 'Helvetica, sans-serif' }}
              >
                예
              </button>
              <button
                onClick={handleCancelModel}
                className={`px-6 py-3 bg-gray-500 text-white rounded-lg font-medium cursor-pointer hover:scale-105 ${buttonHoverEffect}`}
                style={{ fontFamily: 'Helvetica, sans-serif' }}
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