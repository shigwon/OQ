import { useNavigate } from 'react-router-dom';


const MainPage = () => {
    const PageName = '나는야 메인 페이지'
    const navigate = useNavigate();

    const handleUserInfo = async () => {
        navigate('/me')
    }
    

    return (
        <div>여기가 메인인가요? {PageName}
          <div className="flex items-center space-x-2">
            <button type="button" onClick={handleUserInfo} className="px-4 py-2 text-sm font-medium text-white bg-green-500 rounded-md hover:bg-green-600">내 회원 정보</button>
          </div>
        </div>
    )
}

export default MainPage;