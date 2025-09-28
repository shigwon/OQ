
import { useState, useEffect } from 'react'
import './App.css'

import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import useAuthStore from './stores/authStore';
import { initCursorTrail, cleanupCursorTrail } from './utils/cursorTrail';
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
import ChatPage from './pages/ChatPage';
import SelectModel from './pages/SelecteModel';
import CommunityPage from './pages/CommunityPage';
import CommunityPostDetailPage from './pages/CommunityPostDetailPage';
import CreateCommunityPostPage from './pages/CreateCommunityPostPage';

import TryOnPage from './pages/TryOnPage';

function AppContent() {
  const location = useLocation();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const { initializeFromToken } = useAuthStore();

  useEffect(() => {
    const savedDarkMode = localStorage.getItem('darkMode');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedDarkMode !== null) {
      setIsDarkMode(savedDarkMode === 'true');
    } else {
      setIsDarkMode(prefersDark);
    }
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('darkMode', isDarkMode.toString());
  }, [isDarkMode]);

  useEffect(() => {
    initializeFromToken();
  }, [initializeFromToken]);

  // 커서 트레일 효과 - 특정 페이지에서만 활성화
  useEffect(() => {
    const cursorEnabledPages = ['/', '/login', '/signup', '/find-id', '/reset-password'];
    const shouldShowCursor = cursorEnabledPages.includes(location.pathname);

    if (shouldShowCursor) {
      initCursorTrail();
    } else {
      cleanupCursorTrail();
      // 기본 커서 복원
      document.body.style.cursor = 'auto';
      document.documentElement.style.cursor = 'auto';
    }

    return () => {
      cleanupCursorTrail();
      // 기본 커서 복원
      document.body.style.cursor = 'auto';
      document.documentElement.style.cursor = 'auto';
    };
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-white dark:bg-dark-bg text-black dark:text-white transition-colors duration-200">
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
        <Route path="/chat" element={<ChatPage />}/>
        <Route path="/select-model" element={<SelectModel />}/>
        <Route path="/tryon" element={<TryOnPage />}/>

        <Route path="/community" element={<CommunityPage />}/>
        <Route path="/community/post/:postId" element={<CommunityPostDetailPage />}/>
        <Route path="/community/create" element={<CreateCommunityPostPage />}/>

      </Routes>

    </div>
  );
}

function App() {
  return (
    <Router>


      <AppContent />
    </Router>

  )
}

export default App