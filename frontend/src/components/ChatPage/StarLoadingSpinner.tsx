import React from 'react';
import Star1 from '../../assets/loading/Star 1.png';
import Star2 from '../../assets/loading/Star 2.png';
import Star3 from '../../assets/loading/Star 3.png';
import Star4 from '../../assets/loading/Star 4.png';
import Star5 from '../../assets/loading/Star 5.png';
import Star6 from '../../assets/loading/Star 6.png';

const starImages = [Star1, Star2, Star3, Star4, Star5, Star6];

interface StarLoadingSpinnerProps {
  label?: string;
  size?: number;
  className?: string;
}

const StarLoadingSpinner: React.FC<StarLoadingSpinnerProps> = ({ label = '', size = 24, className = '' }) => {
  return (
    <div className={`flex items-center justify-center gap-2 py-1 ${className}`}>
      {starImages.map((star, index) => (
        <img
          key={`loading-star-${index}`}
          src={star}
          alt="로딩 별"
          className="animate-bounce"
          style={{
            height: size,
            width: size,
            animationDelay: `${index * 0.12}s`,
          }}
        />
      ))}
      {label && <span className="ml-1 text-sm text-amber-100 animate-pulse">{label}</span>}
    </div>
  );
};

export default StarLoadingSpinner;
