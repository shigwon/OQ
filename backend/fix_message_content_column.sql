-- Fix message_content column size to support large AI responses
ALTER TABLE chat_messages MODIFY COLUMN message_content TEXT;