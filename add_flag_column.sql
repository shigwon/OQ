-- 옷 추천 버튼 표시를 위한 flag 컬럼 추가
-- flag 값: 0 = 추가 질문, 1 = 최종 추천

ALTER TABLE chat_messages ADD COLUMN flag INT NULL COMMENT '0: 추가 질문, 1: 최종 추천';