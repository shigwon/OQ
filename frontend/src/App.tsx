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
       {/* 다른 라우트들 */}
     </Routes>
   </Router>
    // <>
    //   <div>
    //     <a href="https://vitejs.dev" target="_blank">
    //       <img src={viteLogo} className="logo" alt="Vite logo" />
    //     </a>
    //     <a href="https://react.dev" target="_blank">
    //       <img src={reactLogo} className="logo react" alt="React logo" />
    //     </a>
    //   </div>
    //   <h1>Vite + React</h1>
    //   <div className="card">
    //     <button onClick={() => setCount((count) => count + 1)}>
    //       count is {count}
    //     </button>
    //     <p>
    //       Edit <code>src/App.tsx</code> and save to test HMR
    //     </p>
    //   </div>
    //   <p className="read-the-docs">
    //     Click on the Vite and React logos to learn more
    //   </p>
    // </>
  )
}

export default App