import React, { useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import StyleCategorySelector from '../components/StyleCategorySelector';

const SurveyPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleComplete = useCallback(
    (selectedCategories: number[]) => {
      navigate('/select-model', {
        state: {
          selectedCategories,
          from: location.pathname,
        },
      });
    },
    [navigate, location.pathname]
  );

  const handleSkip = useCallback(() => {
    navigate('/');
  }, [navigate]);

  return (
    <StyleCategorySelector
      onComplete={handleComplete}
      onSkip={handleSkip}
    />
  );
};

export default SurveyPage;