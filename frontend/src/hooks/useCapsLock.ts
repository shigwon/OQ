import { useState, useEffect } from 'react';

/**
 * 캐스락(CapsLock) 상태를 감지하는 커스텀 훅
 * @returns {boolean} 캐스락이 켜져있으면 true, 꺼져있으면 false
 */
export const useCapsLock = () => {
  const [capsLockOn, setCapsLockOn] = useState(false);

  useEffect(() => {
    const handleKeyboardEvent = (event: KeyboardEvent) => {
      // CapsLock 키가 직접 눌린 경우 - getModifierState가 존재하는지 확인
      if (typeof event.getModifierState === 'function') {
        if (event.getModifierState('CapsLock')) {
          setCapsLockOn(true);
        } else {
          setCapsLockOn(false);
        }
      }

      // 대안: 입력된 문자로 캐스락 상태 추정
      // 알파벳 키가 눌렸고, Shift가 안 눌렸는데 대문자인 경우
      if (event.key && event.key.length === 1) {
        const char = event.key;
        const isAlpha = /[a-zA-Z]/.test(char);

        if (isAlpha) {
          const isUpperCase = char === char.toUpperCase();
          const isShiftPressed = event.shiftKey;

          // Shift 없이 대문자 → CapsLock ON
          // Shift와 함께 소문자 → CapsLock ON
          if ((isUpperCase && !isShiftPressed) || (!isUpperCase && isShiftPressed)) {
            setCapsLockOn(true);
          } else {
            setCapsLockOn(false);
          }
        }
      }
    };

    // 키보드 이벤트 리스너 등록
    document.addEventListener('keydown', handleKeyboardEvent);
    document.addEventListener('keyup', handleKeyboardEvent);

    // cleanup
    return () => {
      document.removeEventListener('keydown', handleKeyboardEvent);
      document.removeEventListener('keyup', handleKeyboardEvent);
    };
  }, []);

  return capsLockOn;
};