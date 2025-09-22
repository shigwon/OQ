import React from "react";
import { useNavigate } from 'react-router-dom';
import heroImage from '../assets/source/hero-1.png'; // 히어로 이미지
import tvImage from '../assets/source/Image2.png'; // TV 이미지
import brandsImage from '../assets/source/Image3.png'; // 브랜드 이미지
import reviewImage1 from '../assets/source/Image4.png'; // 리뷰 이미지1
import reviewImage2 from '../assets/source/Image5.png'; // 리뷰 이미지2
import reviewImage3 from '../assets/source/Rectangle.png'; // 리뷰 이미지3

export const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col min-h-screen items-center relative bg-[#F5F5F5] font-sans">
      <img
        className="relative self-stretch w-full h-[750px] object-cover"
        alt="DFY Hero Section"
        src={heroImage}
      />

      <div className="flex flex-col items-center justify-center relative self-stretch w-full py-[120px] px-16">
        <div className="flex items-center justify-center gap-16 relative self-stretch w-full">
          <div className="flex flex-col items-start justify-center gap-12 relative flex-1 grow">
            <div className="flex flex-col items-start gap-6 relative self-stretch w-full">
              <div className="relative self-stretch mt-[-1px] font-bold text-black text-4xl tracking-[-0.72px] leading-[43.2px]">
                A really compelling headline
              </div>
              <p className="relative self-stretch font-medium text-[#333333] text-lg tracking-[-0.09px] leading-[26.1px]">
                Call out a feature, benefit, or value of your site, then link to a page where people can learn more about it.
              </p>
            </div>
            <button
              className="all-[unset] box-border inline-flex items-center justify-center gap-2 px-6 py-3 relative bg-black rounded-full text-white font-medium text-lg transition-all duration-300 hover:bg-gray-800"
              onClick={() => navigate('/signup')}
            >
              <div className="relative whitespace-nowrap">
                Call to action
              </div>
            </button>
          </div>
          <img
            className="relative w-[544px] h-[432px] object-cover rounded-xl shadow-lg"
            alt="Product Image"
            src={tvImage}
          />
        </div>

        <div className="flex items-center justify-center gap-16 relative self-stretch w-full mt-[120px]">
          <img
            className="relative flex-1 grow h-[432px] object-cover rounded-xl shadow-lg"
            alt="Image of brands"
            src={brandsImage}
          />
          <div className="flex flex-col items-start justify-center gap-12 relative flex-1 self-stretch grow">
            <div className="flex flex-col items-start gap-6 relative self-stretch w-full">
              <div className="relative self-stretch mt-[-1px] font-bold text-black text-4xl tracking-[-0.72px] leading-[43.2px]">
                Another scroll-stopper
              </div>
              <p className="relative self-stretch font-medium text-[#333333] text-lg tracking-[-0.09px] leading-[26.1px]">
                When there's one great thing, there's usually another. What's your second thing to showcase?
              </p>
            </div>
            <button
              className="all-[unset] box-border inline-flex items-center justify-center gap-2 px-6 py-3 relative bg-black rounded-full text-white font-medium text-lg transition-all duration-300 hover:bg-gray-800"
              onClick={() => navigate('/login')}
            >
              <div className="relative whitespace-nowrap">
                Another button
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Testimonials Section */}
      <div className="flex flex-col w-full max-w-[1280px] px-16 py-12">
        <header className="flex flex-col items-start gap-4 relative self-stretch w-full mb-12">
          <h2 className="mt-[-1px] font-bold text-black text-5xl tracking-[-0.96px] leading-[57.6px] text-center w-full">
            우리는 이렇게 작업해요 :)
          </h2>
          <p className="font-medium text-[#666666] text-xl tracking-[-0.1px] leading-[29px] text-center w-full">
            만능 agent 쿤 간바레!
          </p>
        </header>

        <div className="flex items-center justify-center gap-8 relative self-stretch w-full flex-wrap">
          <div className="flex flex-col max-w-[388px] h-[280px] items-start justify-between p-8 relative bg-white rounded-2xl border border-solid border-[#E0E0E0] shadow-[0px_12px_32px_rgba(0,0,0,0.05),0px_4px_8px_rgba(0,0,0,0.02)]">
            <p className="relative self-stretch mt-[-1px] font-medium text-[#333333] text-lg tracking-[-0.09px] leading-[26.1px]">
              In the garden of life, some things are just very sweet. This is one of them.
            </p>
            <div className="flex items-center gap-4 relative self-stretch w-full">
              <img className="relative w-12 h-12 rounded-full object-cover" alt="Reviewer image" src={reviewImage1} />
              <div className="flex flex-col items-start gap-0.5 relative flex-1 grow">
                <div className="mt-[-1px] font-semibold text-black leading-6 text-base tracking-[-0.08px]">
                  Andi Antennae
                </div>
                <div className="font-medium text-[#666666] leading-[22.4px] text-base tracking-[-0.08px]">
                  Transport at Suite Nectar
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col max-w-[388px] h-[280px] items-start justify-between p-8 relative bg-white rounded-2xl border border-solid border-[#E0E0E0] shadow-[0px_12px_32px_rgba(0,0,0,0.05),0px_4px_8px_rgba(0,0,0,0.02)]">
            <p className="relative self-stretch mt-[-1px] font-medium text-[#333333] text-lg tracking-[-0.09px] leading-[26.1px]">
              Your expectations will fly sky high. I felt like I was soaring.
            </p>
            <div className="flex items-center gap-4 relative self-stretch w-full">
              <img className="relative w-12 h-12 rounded-full object-cover" alt="Reviewer image" src={reviewImage2} />
              <div className="flex flex-col items-start gap-0.5 relative flex-1 grow">
                <div className="mt-[-1px] font-semibold text-black leading-6 text-base tracking-[-0.08px]">
                  Wanda Wingleton
                </div>
                <div className="font-medium text-[#666666] leading-[22.4px] text-base tracking-[-0.08px]">
                  Lepidopterist at Butterflai
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col max-w-[388px] h-[280px] items-start justify-between p-8 relative bg-white rounded-2xl border border-solid border-[#E0E0E0] shadow-[0px_12px_32px_rgba(0,0,0,0.05),0px_4px_8px_rgba(0,0,0,0.02)]">
            <p className="relative self-stretch mt-[-1px] font-medium text-[#333333] text-lg tracking-[-0.09px] leading-[26.1px]">
              Using this felt like it transformed me completely.
            </p>
            <div className="flex items-center gap-4 relative self-stretch w-full">
              <img className="relative w-12 h-12 rounded-full object-cover" alt="Reviewer image" src={reviewImage3} />
              <div className="flex flex-col items-start gap-0.5 relative flex-1 grow">
                <div className="mt-[-1px] font-semibold text-black leading-6 text-base tracking-[-0.08px]">
                  Carl Caterpillar
                </div>
                <p className="font-medium text-[#666666] leading-[22.4px] text-base tracking-[-0.08px]">
                  Growth at Cocoon & Co.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="relative w-full max-w-[1280px] h-[821px] bg-white mt-12">
        {/* 기존 코드 유지 */}
      </div>
    </div>
  );
};

export default LandingPage;