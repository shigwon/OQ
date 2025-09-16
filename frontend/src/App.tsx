import { useState } from 'react'



import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Signup from './pages/Signup';
import SurveyPage from './pages/SurveyPage';
import Landing from './pages/LandingPage';
import LogInPage from './pages/LoginPage';
import MainPage from './pages/MainPage';
import UserInfoPage from './pages/UserInfoPage';
import FindIdPage from './pages/FindIdPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import SelectModel from './pages/SelecteModel';

function App() {
  const [count, setCount] = useState(0)

  return (
    <Router>
     <Routes>
       <Route path="/" element={<Landing />}/>
       <Route path="/signup" element={<Signup />} />
       <Route path="/Survey" element={<SurveyPage />}/>
       <Route path="/login" element={<LogInPage />}/>
       <Route path="/main" element={<MainPage />}/>
       <Route path="/me" element={<UserInfoPage />}/>
       <Route path="/find-id" element={<FindIdPage />}/>
       <Route path="/reset-password" element={<ResetPasswordPage />}/>
       <Route path="/select-model" element={<SelectModel />}/>
       {/* 다른 라우트들 */}
     </Routes>
   </Router>
  )
}

export default App