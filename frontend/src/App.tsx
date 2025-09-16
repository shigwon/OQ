import { useState } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Signup from './pages/Signup';
import SurveyPage from './pages/SurveyPage';
import Landing from './pages/LandingPage';
import LogInPage from './pages/LoginPage';
import MainPage from './pages/MainPage';
import UserInfoPage from './pages/UserInfoPage';
import FindIdPage from './pages/FindIdPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import EditUserInfoPage from './pages/EditUserInfoPage';
import AdminPage from './pages/AdminPage';
import TryOnPage from './pages/TryOnPage';

function App() {
  const [count, setCount] = useState(0)

  return (
    <Router>
     <Routes>
       <Route path="/" element={<Landing />}/>
       <Route path="/signup" element={<Signup />} />
       <Route path="/survey" element={<SurveyPage />}/>
       <Route path="/login" element={<LogInPage />}/>
       <Route path="/main" element={<MainPage />}/>
       <Route path="/me" element={<UserInfoPage />}/>
       <Route path="/find-id" element={<FindIdPage />}/>
       <Route path="/reset-password" element={<ResetPasswordPage />}/>
       <Route path="/edituserinfo" element={<EditUserInfoPage />}/>
       <Route path="/admin" element={<AdminPage />}/>
       <Route path="/tryonpage" element={<TryOnPage/>}/>
       {/* 다른 라우트들 */}
     </Routes>
   </Router>
  )
}

export default App