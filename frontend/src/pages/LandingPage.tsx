import React from "react";
import { useNavigate } from 'react-router-dom';
import chatgptImage202599104155 from '../assets/source/ChatGPT Image 2025년 9월 9일 오전 10_41_55.png';
import hero1 from '../assets/source/hero-1.png';
import image2 from '../assets/source/Image2.png';
import image3 from '../assets/source/Image3.png';
import image4 from '../assets/source/Image4.png';
import image from '../assets/source/Image2.png';
import image5 from '../assets/source/Image5.png';
import rectangle2 from '../assets/source/Rectangle.png';
import rectangle from '../assets/source/Rectangle.png';

export const LandingPage = () => {
    const navigate = useNavigate();

  return (
    <div className="flex flex-col min-h-screen items-center relative bg-white">
      <img
        className="relative self-stretch w-full h-[750px] object-cover"
        alt="Hero"
        src={hero1}
      />

      <div className="flex-[0_0_auto] flex flex-col items-center justify-center relative self-stretch w-full">
        <div className="pt-[120px] pb-10 px-16 flex items-center justify-center gap-16 relative self-stretch w-full flex-[0_0_auto]">
          <div className="flex flex-col items-start justify-center gap-12 relative flex-1 self-stretch grow">
            <div className="flex flex-col items-start gap-6 relative self-stretch w-full flex-[0_0_auto]">
              <div className="relative flex items-center justify-center self-stretch mt-[-1.00px] [font-family:'Inter-Bold',Helvetica] font-bold text-black text-4xl tracking-[-0.72px] leading-[43.2px]">
                A really compelling headline
              </div>

              <p className="relative flex items-center justify-center self-stretch [font-family:'Inter-Medium',Helvetica] font-medium text-[#0000008c] text-lg tracking-[-0.09px] leading-[26.1px]">
                Call out a feature, benefit, or value of your site, then link to
                a page where people can learn more about it.
              </p>
            </div>

            <button 
              className="all-[unset] box-border inline-flex items-center justify-center gap-2 px-4 py-3 relative flex-[0_0_auto] bg-black rounded-xl"
              onClick={() => navigate('/signup')}
            >
              <div className="w-fit mt-[-1.00px] [font-family:'Inter-Medium',Helvetica] font-medium text-white text-lg text-center tracking-[-0.09px] leading-[26.1px] whitespace-nowrap relative flex items-center justify-center">
                Call to action
              </div>
            </button>
          </div>

          <img
            className="relative w-[544px] h-[432px] object-cover"
            alt="Rectangle"
            src={rectangle}
          />
        </div>

        <div className="pt-10 pb-[120px] px-16 flex items-center justify-center gap-16 relative self-stretch w-full flex-[0_0_auto]">
          <img
            className="relative flex-1 grow h-[432px] object-cover"
            alt="Image"
            src={image5}
          />

          <div className="flex flex-col items-start justify-center gap-12 relative flex-1 self-stretch grow">
            <div className="flex flex-col items-start gap-6 relative self-stretch w-full flex-[0_0_auto]">
              <div className="relative flex items-center justify-center self-stretch mt-[-1.00px] [font-family:'Inter-Bold',Helvetica] font-bold text-black text-4xl tracking-[-0.72px] leading-[43.2px]">
                Another scroll-stopper
              </div>

              <p className="relative flex items-center justify-center self-stretch [font-family:'Inter-Medium',Helvetica] font-medium text-[#0000008c] text-lg tracking-[-0.09px] leading-[26.1px]">
                When there's one great thing, there's usually another. What's
                your second thing to showcase?
              </p>
            </div>

            <button 
              className="all-[unset] box-border w-[162px] gap-2 px-4 py-3 flex-[0_0_auto] bg-black rounded-xl relative flex items-center justify-center"
              onClick={() => navigate('/login')}
            >
              <div className="relative [display:-webkit-box] items-center justify-center flex-1 mt-[-1.00px] [font-family:'Inter-Medium',Helvetica] font-medium text-white text-lg text-center tracking-[-0.09px] leading-[26.1px] overflow-hidden text-ellipsis [-webkit-line-clamp:1] [-webkit-box-orient:vertical]">
                Another button
              </div>
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center relative self-stretch w-full">
        <div className="pt-[120px] pb-10 px-16 flex items-center justify-center gap-16 relative self-stretch w-full flex-[0_0_auto]">
          <div className="flex flex-col items-start justify-center gap-12 relative flex-1 self-stretch grow">
            <div className="flex flex-col items-start gap-6 relative self-stretch w-full flex-[0_0_auto]">
              <div className="relative flex items-center justify-center self-stretch mt-[-1.00px] [font-family:'Inter-Bold',Helvetica] font-bold text-black text-4xl tracking-[-0.72px] leading-[43.2px]">
                A really compelling headline
        </div>

              <p className="relative flex items-center justify-center self-stretch [font-family:'Inter-Medium',Helvetica] font-medium text-[#0000008c] text-lg tracking-[-0.09px] leading-[26.1px]">
                Call out a feature, benefit, or value of your site, then link to
                a page where people can learn more about it.
              </p>
            </div>

            <button className="all-[unset] box-border inline-flex items-center justify-center gap-2 px-4 py-3 relative flex-[0_0_auto] bg-black rounded-xl">
              <div className="w-fit mt-[-1.00px] [font-family:'Inter-Medium',Helvetica] font-medium text-white text-lg text-center tracking-[-0.09px] leading-[26.1px] whitespace-nowrap relative flex items-center justify-center">
                Call to action
              </div>
            </button>
          </div>

          <img
            className="relative w-[544px] h-[432px] object-cover"
            alt="Rectangle"
            src={rectangle2}
          />
        </div>

        <div className="flex flex-col w-[1280px] h-[584px] items-start gap-12 px-16 py-12 relative">
          <header className="flex flex-col items-start gap-4 relative self-stretch w-full flex-[0_0_auto] bg-transparent">
            <div className="mt-[-1.00px] [font-family:'Inter-Bold',Helvetica] font-bold text-black text-5xl tracking-[-0.96px] leading-[57.6px] relative flex items-center justify-center self-stretch">
              우리는 이렇게 작업해요 :)
            </div>

            <div className="[font-family:'Inter-Medium',Helvetica] font-medium text-[#0000008c] text-xl tracking-[-0.10px] leading-[29.0px] relative flex items-center justify-center self-stretch">
              만능 agent 쿤 간바레!
            </div>
          </header>

          <div className="flex items-center justify-center gap-8 pl-8 pr-0 py-0 relative self-stretch w-full flex-[0_0_auto]">
            <div className="flex flex-col max-w-[388px] w-[336px] h-[280px] items-start justify-between p-8 relative bg-white rounded-2xl overflow-hidden border border-solid border-[#0000001a] shadow-[0px_12px_32px_#0000000a,0px_4px_8px_#00000005]">
              <p className="relative self-stretch mt-[-1.00px] [font-family:'Inter-Medium',Helvetica] font-medium text-black text-lg tracking-[-0.09px] leading-[26.1px]">
                In the garden of life, some things are just very sweet. This is
                one of them.
              </p>

              <div className="flex items-center gap-4 relative self-stretch w-full flex-[0_0_auto]">
                <img
                  className="relative w-12 h-12 aspect-[1] object-cover"
                  alt="Image"
                  src={image3}
                />

                <div className="flex flex-col items-start gap-0.5 relative flex-1 grow">
                  <div className="mt-[-1.00px] [font-family:'Inter-SemiBold',Helvetica] font-semibold text-black leading-6 relative flex items-center justify-center self-stretch text-base tracking-[-0.08px]">
                    Andi Antennae
                  </div>

                  <div className="[font-family:'Inter-Medium',Helvetica] font-medium text-[#0000008c] leading-[22.4px] relative flex items-center justify-center self-stretch text-base tracking-[-0.08px]">
                    Transport at Suite Nectar
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col max-w-[388px] w-[336px] h-[280px] items-start justify-between p-8 relative bg-white rounded-2xl overflow-hidden border border-solid border-[#0000001a] shadow-[0px_12px_32px_#0000000a,0px_4px_8px_#00000005]">
              <p className="relative flex items-center justify-center w-[272px] mt-[-1.00px] [font-family:'Inter-Medium',Helvetica] font-medium text-black text-lg tracking-[-0.09px] leading-[26.1px]">
                Your expectations will fly sky high. I felt like I was soaring.
              </p>

              <div className="flex items-center gap-4 relative self-stretch w-full flex-[0_0_auto]">
                <img
                  className="relative w-12 h-12 aspect-[1] object-cover"
                  alt="Image"
                  src={image4}
                />

                <div className="flex flex-col items-start gap-0.5 relative flex-1 grow">
                  <div className="mt-[-1.00px] [font-family:'Inter-SemiBold',Helvetica] font-semibold text-black leading-6 relative flex items-center justify-center self-stretch text-base tracking-[-0.08px]">
                    Wanda Wingleton
                  </div>

                  <div className="[font-family:'Inter-Medium',Helvetica] font-medium text-[#0000008c] leading-[22.4px] relative flex items-center justify-center self-stretch text-base tracking-[-0.08px]">
                    Lepidopterist at Butterflai
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col max-w-[388px] w-[336px] h-[280px] items-start justify-between p-8 relative bg-white rounded-2xl overflow-hidden border border-solid border-[#0000001a] shadow-[0px_12px_32px_#0000000a,0px_4px_8px_#00000005]">
              <p className="relative flex items-center justify-center w-[272px] mt-[-1.00px] [font-family:'Inter-Medium',Helvetica] font-medium text-black text-lg tracking-[-0.09px] leading-[26.1px]">
                Using this felt like it transformed me completely.
              </p>

              <div className="flex items-center gap-4 relative self-stretch w-full flex-[0_0_auto]">
                <img
                  className="relative w-12 h-12 aspect-[1] object-cover"
                  alt="Image"
                  src={image}
                />

                <div className="flex flex-col items-start gap-0.5 relative flex-1 grow">
                  <div className="mt-[-1.00px] [font-family:'Inter-SemiBold',Helvetica] font-semibold text-black leading-6 relative flex items-center justify-center self-stretch text-base tracking-[-0.08px]">
                    Carl Caterpillar
          </div>

                  <p className="[font-family:'Inter-Medium',Helvetica] font-medium text-[#0000008c] leading-[22.4px] relative flex items-center justify-center self-stretch text-base tracking-[-0.08px]">
                    Growth at Cocoon &amp; Co.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative w-[1280px] h-[821px] bg-white">
        <div className="absolute top-[111px] left-[calc(50.00%_-_562px)] w-[1124px] h-[187px] flex bg-white rounded-[999px] overflow-hidden border border-solid border-black">
          <p className="flex items-center justify-center mt-[67.5px] w-[634px] h-[52px] ml-[245px] [font-family:'Inter-Medium',Helvetica] font-medium text-black text-4xl tracking-[-0.18px] leading-[52.2px] whitespace-nowrap">
            궁금하지 않나요? OQ 이후 당신의 모습이?
          </p>
        </div>

        <div className="absolute top-[426px] left-[calc(50.00%_-_393px)] h-[186px] flex items-center justify-center [font-family:'Inter-Medium',Helvetica] font-medium text-black text-9xl tracking-[-0.64px] leading-[185.6px] whitespace-nowrap">
          OQ&nbsp;&nbsp;&nbsp;&nbsp;is&nbsp;&nbsp;&nbsp;&nbsp;real
        </div>

        <div className="absolute top-[436px] left-[825px] w-[213px] h-[18px] flex gap-[41px]">
          <div className="w-[18px] h-[18px] bg-[#000000d6] rounded-[9px] border border-solid border-[#33302e91]" />

          <div className="w-[18px] h-[18px] bg-[#000000d6] rounded-[9px] border border-solid border-[#33302e91]" />

          <div className="w-[18px] h-[18px] bg-[#000000d6] rounded-[9px] border border-solid border-[#33302e91]" />

          <div className="w-[18px] h-[18px] bg-[#000000d6] rounded-[9px] border border-solid border-[#33302e91]" />
        </div>

        <img
          className="absolute top-[263px] left-[calc(50.00%_-_38px)] w-[50px] h-[75px] aspect-[0.67] object-cover"
          alt="Chatgpt image"
          src={chatgptImage202599104155}
        />
      </div>
    </div>
  );
}



export default LandingPage;

