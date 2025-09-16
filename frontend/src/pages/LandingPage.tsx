import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const LandingPage = () => {
    const navigate = useNavigate();
    const [currentSlide, setCurrentSlide] = useState(0);

    const slides = [
      {
        title: "당신만의 스타일을",
        subtitle: "발견하세요",
        image: "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&h=1200&fit=crop",
        gradient: "from-pink-500 to-purple-600"
      },
      {
        title: "AI가 추천하는",
        subtitle: "퍼스널 스타일링",
        image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800&h=1200&fit=crop",
        gradient: "from-blue-500 to-teal-600"
      },
      {
        title: "트렌드를 리드하는",
        subtitle: "패션 큐레이션",
        image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800&h=1200&fit=crop",
        gradient: "from-orange-500 to-red-600"
      }
    ];

    useEffect(() => {
      const timer = setInterval(() => {
        setCurrentSlide((prev) => (prev + 1) % slides.length);
      }, 3000);
      return () => clearInterval(timer);
    }, []);

    const handleSignUpPage = () => {
      navigate('/signup')
    }
    const handleLogInPage = () => {
      navigate('/login')
    }

    return (
      <div className="min-h-screen bg-black relative overflow-hidden">
        {/* 배경 이미지 슬라이드 */}
        <div className="absolute inset-0">
          {slides.map((slide, index) => (
            <div
              key={index}
              className={`absolute inset-0 transition-opacity duration-1000 ${
                index === currentSlide ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <img
                src={slide.image}
                alt=""
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-black/50 to-black/90"></div>
            </div>
          ))}
        </div>

        {/* 콘텐츠 */}
        <div className="relative z-10 min-h-screen flex flex-col justify-between px-6 py-12 safe-top safe-bottom">
          {/* 상단 로고 */}
          <div className="text-center pt-12">
            <div className="w-20 h-20 bg-white/10 backdrop-blur-sm rounded-3xl mx-auto mb-6 flex items-center justify-center">
              <span className="text-white text-2xl font-bold">F</span>
            </div>
          </div>

          {/* 중앙 타이틀 */}
          <div className="text-center text-white">
            <div className="space-y-2 mb-8">
              {slides.map((slide, index) => (
                <div
                  key={index}
                  className={`transition-all duration-500 ${
                    index === currentSlide
                      ? 'opacity-100 transform translate-y-0'
                      : 'opacity-0 transform -translate-y-4 absolute'
                  }`}
                >
                  <h1 className="text-5xl font-bold mb-2">{slide.title}</h1>
                  <h2 className={`text-4xl font-bold bg-gradient-to-r ${slide.gradient} bg-clip-text text-transparent`}>
                    {slide.subtitle}
                  </h2>
                </div>
              ))}
            </div>

            {/* 슬라이드 인디케이터 */}
            <div className="flex justify-center space-x-2 mb-12">
              {slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    index === currentSlide
                      ? 'w-8 bg-white'
                      : 'w-2 bg-white/40'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* 하단 버튼 */}
          <div className="space-y-4">
            <button
              onClick={handleSignUpPage}
              className="w-full py-5 bg-white text-black font-semibold rounded-2xl transition-all duration-200 active:scale-95 hover:shadow-xl"
            >
              시작하기
            </button>
            <button
              onClick={handleLogInPage}
              className="w-full py-5 bg-white/10 backdrop-blur-sm text-white font-semibold rounded-2xl border border-white/20 transition-all duration-200 active:scale-95 hover:bg-white/20"
            >
              이미 계정이 있으신가요?
            </button>

            <p className="text-center text-white/60 text-xs mt-6">
              가입하시면 서비스 약관 및 개인정보 처리방침에 동의하게 됩니다
            </p>
          </div>
        </div>
      </div>
    )
}



export default LandingPage;

