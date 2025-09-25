package com.ssafy.oq.chat.service;

import com.ssafy.oq.chat.dto.ChatMessageRequestDto;
import com.ssafy.oq.chat.dto.ChatMessageResponseDto;
import com.ssafy.oq.chat.dto.ClothingRecommendationDto;
import com.ssafy.oq.chat.dto.SaveRecommendationRequestDto;
import com.ssafy.oq.chat.entity.ChatMessage;
import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.chat.entity.ClothingRecommendation;
import com.ssafy.oq.chat.entity.RecommendationItem;
import com.ssafy.oq.chat.repository.ChatMessageRepository;
import com.ssafy.oq.chat.repository.ChatSessionRepository;
import com.ssafy.oq.chat.repository.ClothingRecommendationRepository;
import com.ssafy.oq.chat.repository.RecommendationItemRepository;
import java.util.List;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ChatMessageServiceImpl implements ChatMessageService {

    private final ChatMessageRepository chatMessageRepository;
    private final ChatSessionRepository chatSessionRepository;
    private final ClothingRecommendationRepository clothingRecommendationRepository;
    private final RecommendationItemRepository recommendationItemRepository;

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
    public ChatMessage createChatMessage(ChatMessage chatMessage) {
        return chatMessageRepository.save(chatMessage);
    }

    @Override
    @Transactional
    public void saveRecommendations(SaveRecommendationRequestDto requestDto) {
        ChatMessage chatMessage = chatMessageRepository.findById(requestDto.getChatMessageId())
                .orElseThrow(() -> new RuntimeException("Message not found"));

        for (SaveRecommendationRequestDto.RecommendationSetDto setDto : requestDto.getSets()) {
            ClothingRecommendation recommendation = ClothingRecommendation.builder()
                    .chatMessage(chatMessage)
                    .setNumber(setDto.getSetNumber())
                    .title(setDto.getTitle())
                    .description(setDto.getDescription())
                    .stylingTips(setDto.getStylingTips())
                    .tpoReason(setDto.getTpoReason())
                    .build();

            ClothingRecommendation savedRecommendation = clothingRecommendationRepository.save(recommendation);

            for (SaveRecommendationRequestDto.RecommendationItemRequestDto itemDto : setDto.getItems()) {
                RecommendationItem item = RecommendationItem.builder()
                        .clothingRecommendation(savedRecommendation)
                        .clothingType(itemDto.getClothingType())
                        .filename(itemDto.getFilename())
                        .imageBase64(itemDto.getImageBase64())
                        .build();
                recommendationItemRepository.save(item);
            }
        }
    }

    @Override
    public ChatMessageResponseDto getMessageWithRecommendations(int chatMessageId) {
        ChatMessage chatMessage = chatMessageRepository.findById(chatMessageId)
                .orElseThrow(() -> new RuntimeException("Message not found"));

        if (Boolean.TRUE.equals(chatMessage.getIsRecommendation())) {
            List<ClothingRecommendation> recommendations =
                    clothingRecommendationRepository.findAllByChatMessage(chatMessage);

            List<ClothingRecommendationDto> recommendationDtos = recommendations.stream()
                    .map(ClothingRecommendationDto::from)
                    .collect(Collectors.toList());

            return ChatMessageResponseDto.fromWithRecommendations(chatMessage, recommendationDtos);
        }

        return ChatMessageResponseDto.from(chatMessage);
    }
}
