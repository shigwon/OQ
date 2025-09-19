package com.ssafy.oq.chat.service;

import com.ssafy.oq.chat.dto.ChatMessageRequestDto;
import com.ssafy.oq.chat.dto.ChatMessageResponseDto;
import com.ssafy.oq.chat.entity.ChatMessage;
import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.chat.repository.ChatMessageRepository;
import com.ssafy.oq.chat.repository.ChatSessionRepository;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ChatMessageServiceImpl implements ChatMessageService {

    private final ChatMessageRepository chatMessageRepository;
    private final ChatSessionRepository chatSessionRepository;

    @Override
    public List<ChatMessage> getUserChatMessage(int chatSessionId) {
        ChatSession chatSession = chatSessionRepository.findByChatSessionId(chatSessionId);
        return chatMessageRepository.findAllByChatSession(chatSession);
    }

    @Override
    @Transactional
    public ChatMessageResponseDto updateMessage(ChatMessageRequestDto chatMessageRequestDto) {
        ChatMessage chatMessage = chatMessageRepository.getReferenceById(
                chatMessageRequestDto.getChatMessageId());
        chatMessage.setMessageContent(chatMessageRequestDto.getMessageContent());

        ChatMessage savedMessage = chatMessageRepository.save(chatMessage);
        return ChatMessageResponseDto.from(savedMessage);
    }

    @Override
    public void createChatMessage(ChatMessage chatMessage) {
        chatMessageRepository.save(chatMessage);
    }
}
