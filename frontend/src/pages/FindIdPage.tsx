import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const FindIdPage: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    verificationCode: ''
  });
  const [foundId, setFoundId] = useState('');
  const [createdAt, setCreatedAt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showVerificationInput, setShowVerificationInput] = useState(false);
  const [isEmailVerified, setIsEmailVerified] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const sendVerificationCode = async () => {
    if (!formData.name || !formData.email) {
      setError('이름과 이메일을 모두 입력해주세요.');
      return;
    }

    setIsLoading(true);
    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/users/email/send?email=${formData.email}&type=FIND_ID`, null);
      setShowVerificationInput(true);
      setError('');
    } catch (error: any) {
      setError(error.response?.data?.message || '이메일 발송에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const verifyCode = async () => {
    if (!formData.verificationCode) {
      setError('인증 코드를 입력해주세요.');
      return;
    }

    try {
      await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/users/email/verify`, {
        email: formData.email,
        verificationCode: formData.verificationCode
      });
      setIsEmailVerified(true);
      setError('');
    } catch (error: any) {
      setError(error.response?.data?.message || '인증 코드가 일치하지 않습니다.');
    }
  };

  const findId = async () => {
    if (!formData.name || !formData.email) {
      setError('이름과 이메일을 입력해주세요.');
      return;
    }

    if (!isEmailVerified) {
      setError('이메일 인증을 완료해주세요.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/api/users/find-id`, {
        name: formData.name,
        email: formData.email,
        verificationCode: formData.verificationCode
      });

      setFoundId(response.data.loginId);
      setCreatedAt(response.data.createdAt);
    } catch (error: any) {
      setError(error.response?.data?.message || '아이디 찾기에 실패했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (foundId) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
            아이디 찾기 완료
          </h2>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
            <div className="space-y-6">
              <div className="text-center">
                <div className="bg-gray-50 rounded-lg p-6">
                  <p className="text-sm text-gray-600 mb-2">회원님의 아이디는</p>
                  <p className="text-2xl font-bold text-indigo-600 mb-4">{foundId}</p>
                  <p className="text-sm text-gray-500">
                    가입일: {formatDate(createdAt)}
                  </p>
                </div>
              </div>

              <div className="flex space-x-3">
                <button
                  onClick={() => navigate('/login')}
                  className="flex-1 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  로그인하기
                </button>
                <button
                  onClick={() => navigate('/reset-password')}
                  className="flex-1 py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  비밀번호 찾기
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          아이디 찾기
        </h2>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <div className="space-y-6">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                이름
              </label>
              <input
                type="text"
                name="name"
                id="name"
                value={formData.name}
                onChange={handleInputChange}
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                placeholder="이름을 입력하세요"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                이메일
              </label>
              <div className="flex space-x-2">
                <input
                  type="email"
                  name="email"
                  id="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  disabled={isEmailVerified}
                  className="flex-1 border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-100"
                  placeholder="이메일을 입력하세요"
                />
                <button
                  onClick={sendVerificationCode}
                  disabled={isLoading || !formData.name || !formData.email || isEmailVerified}
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isEmailVerified ? '인증 완료' : isLoading ? '발송 중...' : '인증코드 발송'}
                </button>
              </div>
            </div>

            {showVerificationInput && !isEmailVerified && (
              <div>
                <label htmlFor="verificationCode" className="block text-sm font-medium text-gray-700">
                  인증 코드
                </label>
                <div className="flex space-x-2">
                  <input
                    type="text"
                    name="verificationCode"
                    id="verificationCode"
                    value={formData.verificationCode}
                    onChange={handleInputChange}
                    className="flex-1 border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="인증 코드 6자리를 입력하세요"
                    maxLength={6}
                  />
                  <button
                    onClick={verifyCode}
                    disabled={!formData.verificationCode}
                    className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    인증
                  </button>
                </div>
                <p className="mt-2 text-sm text-gray-500">
                  이메일로 발송된 6자리 인증 코드를 입력해주세요.
                </p>
              </div>
            )}

            {error && (
              <div className="text-red-600 text-sm mt-2">{error}</div>
            )}

            <div className="flex space-x-3">
              <button
                onClick={() => navigate('/login')}
                className="flex-1 py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                취소
              </button>
              <button
                onClick={findId}
                disabled={isLoading || !isEmailVerified}
                className="flex-1 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? '찾는 중...' : '아이디 찾기'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FindIdPage;