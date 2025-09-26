import React from 'react';

interface CapsLockWarningProps {
  show: boolean;
  position?: 'top' | 'bottom';
}

const CapsLockWarning: React.FC<CapsLockWarningProps> = ({ show, position = 'bottom' }) => {
  if (!show) return null;

  return (
    <div
      style={{
        position: 'absolute',
        [position]: position === 'bottom' ? '-35px' : '-35px',
        left: '0',
        right: '0',
        backgroundColor: '#fbbf24',
        color: '#92400e',
        padding: '8px 12px',
        borderRadius: '6px',
        fontSize: '13px',
        fontWeight: '500',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        boxShadow: '0 2px 8px rgba(251, 191, 36, 0.3)',
        border: '1px solid #f59e0b',
        zIndex: 10,
        animation: 'slideIn 0.3s ease-out'
      }}
    >
      <span style={{ fontSize: '14px' }}>⚠️</span>
      <span>Caps Lock이 켜져 있습니다</span>

      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(${position === 'bottom' ? '10px' : '-10px'});
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default CapsLockWarning;