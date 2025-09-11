import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const LandingPage = () => {
    const PageName = '여기는 설문조사 페이지 입니다.'
    const navigate = useNavigate();
    const handleSignUpPage = () => {
      navigate('/signup')
    }
    const handleLogInPage = () => {
      navigate('/login')
    }
    return (
      <div>PageName : {PageName}
          <div className="flex items-center space-x-2">
            <button type="button" onClick={handleSignUpPage} className="px-4 py-2 text-sm font-medium text-white bg-green-500 rounded-md hover:bg-green-600">회원가입</button>
            <button type="button" onClick={handleLogInPage} className="px-4 py-2 text-sm font-medium text-white bg-green-500 rounded-md hover:bg-green-600">로그인</button>          
          </div>
          
      </div>  
    )
}



export default LandingPage;

