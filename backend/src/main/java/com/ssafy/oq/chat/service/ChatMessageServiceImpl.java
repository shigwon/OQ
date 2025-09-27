package com.ssafy.oq.chat.service;

import com.ssafy.oq.chat.dto.ChatMessageRequestDto;
import com.ssafy.oq.chat.dto.ChatMessageResponseDto;
import com.ssafy.oq.chat.dto.ClothingRecommendationDto;
import com.ssafy.oq.chat.dto.SaveRecommendationRequestDto;
import com.ssafy.oq.chat.dto.UpdateRecommendationImagesRequestDto;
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
                        .categoryName(itemDto.getCategoryName())
                        .color(itemDto.getColor())
                        .material(itemDto.getMaterial())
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

    @Override
    @Transactional
    public void updateRecommendationImages(int chatMessageId, int setNumber, UpdateRecommendationImagesRequestDto requestDto) {
        try {
            System.out.println("=== updateRecommendationImages 시작 ===");
            System.out.println("chatMessageId: " + chatMessageId);
            System.out.println("setNumber: " + setNumber);
            System.out.println("topImage null 여부: " + (requestDto.getTopImage() == null));
            System.out.println("bottomImage null 여부: " + (requestDto.getBottomImage() == null));

            if (requestDto.getTopImage() != null) {
                System.out.println("topImage filename: " + requestDto.getTopImage().getFilename());
                System.out.println("topImage base64 길이: " +
                    (requestDto.getTopImage().getImageBase64() != null ?
                     requestDto.getTopImage().getImageBase64().length() : "null"));
            }

            if (requestDto.getBottomImage() != null) {
                System.out.println("bottomImage filename: " + requestDto.getBottomImage().getFilename());
                System.out.println("bottomImage base64 길이: " +
                    (requestDto.getBottomImage().getImageBase64() != null ?
                     requestDto.getBottomImage().getImageBase64().length() : "null"));
            }

            // 1. ChatMessage 존재 확인
            System.out.println("1. ChatMessage 조회 중...");
            ChatMessage chatMessage = chatMessageRepository.findById(chatMessageId)
                    .orElseThrow(() -> new RuntimeException("Message not found"));
            System.out.println("ChatMessage 조회 성공: " + chatMessage.getChatMessageId());

            // 2. 해당 메시지의 특정 setNumber를 가진 추천 찾기
            System.out.println("2. ClothingRecommendation 조회 중...");
            ClothingRecommendation recommendation = clothingRecommendationRepository
                    .findByChatMessageAndSetNumber(chatMessage, setNumber)
                    .orElseThrow(() -> new RuntimeException("Recommendation not found"));
            System.out.println("ClothingRecommendation 조회 성공: " + recommendation.getRecommendationId());

            // 3. 해당 추천의 RecommendationItem들 찾기
            System.out.println("3. RecommendationItem들 조회 중...");
            List<RecommendationItem> items = recommendationItemRepository
                    .findByClothingRecommendation(recommendation);
            System.out.println("조회된 RecommendationItem 개수: " + items.size());

            for (RecommendationItem item : items) {
                System.out.println("아이템 ID: " + item.getItemId() + ", 타입: " + item.getClothingType());
            }

            // 4. 상의와 하의 아이템 업데이트
            System.out.println("4. 아이템 업데이트 시작...");
            int updatedCount = 0;
            for (RecommendationItem item : items) {
                try {
                    if ("상의".equals(item.getClothingType()) && requestDto.getTopImage() != null) {
                        System.out.println("상의 아이템 업데이트 중: " + item.getItemId());
                        String oldFilename = item.getFilename();
                        int oldBase64Length = item.getImageBase64() != null ? item.getImageBase64().length() : 0;

                        item.setFilename(requestDto.getTopImage().getFilename());
                        item.setImageBase64(requestDto.getTopImage().getImageBase64());

                        RecommendationItem savedItem = recommendationItemRepository.save(item);
                        System.out.println("상의 아이템 저장 성공!");
                        System.out.println("기존 filename: " + oldFilename + " -> 새 filename: " + savedItem.getFilename());
                        System.out.println("기존 base64 길이: " + oldBase64Length + " -> 새 base64 길이: " +
                            (savedItem.getImageBase64() != null ? savedItem.getImageBase64().length() : 0));
                        updatedCount++;

                    } else if ("하의".equals(item.getClothingType()) && requestDto.getBottomImage() != null) {
                        System.out.println("하의 아이템 업데이트 중: " + item.getItemId());
                        String oldFilename = item.getFilename();
                        int oldBase64Length = item.getImageBase64() != null ? item.getImageBase64().length() : 0;

                        item.setFilename(requestDto.getBottomImage().getFilename());
                        item.setImageBase64(requestDto.getBottomImage().getImageBase64());

                        RecommendationItem savedItem = recommendationItemRepository.save(item);
                        System.out.println("하의 아이템 저장 성공!");
                        System.out.println("기존 filename: " + oldFilename + " -> 새 filename: " + savedItem.getFilename());
                        System.out.println("기존 base64 길이: " + oldBase64Length + " -> 새 base64 길이: " +
                            (savedItem.getImageBase64() != null ? savedItem.getImageBase64().length() : 0));
                        updatedCount++;
                    }
                } catch (Exception itemException) {
                    System.err.println("아이템 업데이트 실패 - 아이템 ID: " + item.getItemId());
                    System.err.println("에러 메시지: " + itemException.getMessage());
                    itemException.printStackTrace();
                    throw itemException; // 트랜잭션 롤백을 위해 다시 던짐
                }
            }

            System.out.println("총 " + updatedCount + "개 아이템 업데이트 완료");
            System.out.println("=== updateRecommendationImages 성공적으로 완료 ===");

        } catch (Exception e) {
            System.err.println("=== updateRecommendationImages 실패 ===");
            System.err.println("에러 클래스: " + e.getClass().getSimpleName());
            System.err.println("에러 메시지: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("이미지 업데이트 실패: " + e.getMessage(), e);
        }
    }
}
