package com.ssafy.oq.ai.controller;

import com.ssafy.oq.ai.dto.AiRequestDto;
import com.ssafy.oq.ai.dto.AiResponseDto;
import com.ssafy.oq.ai.service.AiService;
import com.ssafy.oq.ai.service.KafkaAiService;
import com.ssafy.oq.ai.service.HadoopService;
import com.ssafy.oq.ai.util.ImageCompressor;
import com.ssafy.oq.chat.dto.SaveRecommendationRequestDto;
import com.ssafy.oq.chat.dto.ChatMessageResponseDto;
import com.ssafy.oq.chat.entity.ChatMessage;
import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.chat.entity.SenderType;
import com.ssafy.oq.chat.service.ChatMessageService;
import com.ssafy.oq.chat.service.ChatSessionService;
import com.ssafy.oq.user.entity.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import jakarta.validation.Valid;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

@Tag(name = "AI Service", description = "AI 추천 서비스 API")
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@Slf4j
public class AiController {

    private final AiService aiService;
    private final KafkaAiService kafkaAiService;
    private final ChatMessageService chatMessageService;
    private final ChatSessionService chatSessionService;
    private final HadoopService hadoopService;

    /**
     * AI 서버로 추천 요청 전달
     * @param requestDto AI 요청 DTO
     * @return AI 응답 데이터
     */
    @Operation(summary = "AI 추천 요청", description = "AI 서버로 코디 추천 요청을 전달합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "AI 요청 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "500", description = "AI 서버 연결 실패")
    })
    @PostMapping("/request")
    public ResponseEntity<AiResponseDto> forwardToAiServer(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Valid @RequestBody AiRequestDto requestDto) {
        log.info("AI 요청 받음 (Kafka): userId={}, sessionId={}", user.getUserId(), requestDto.getSessionId());
        ChatSession chatSession = chatSessionService.getChatSessionEntityById(requestDto.getSessionId());
        ChatMessage chatMessage = ChatMessage.builder()
                .chatSession(chatSession)
                .messageContent(requestDto.getMessage())
                .senderType(SenderType.User)
                .build();
        chatMessageService.createChatMessage(chatMessage);
        try {
            Map<String, Object> requestBody = convertToMap(requestDto, user);
            log.info("Kafka로 전송할 요청 데이터: {}", requestBody);

            Map<String, Object> response = kafkaAiService.forwardRequestViaKafka(requestBody);
            log.info("Kafka에서 응답 받음: {}", response);

            AiResponseDto responseDto = convertToResponseDto(response);
            log.info("변환된 응답 DTO: {}", responseDto);

            return ResponseEntity.ok(responseDto);
        } catch (Exception e) {
            log.error("Kafka AI 요청 실패", e);

            AiResponseDto errorResponse = AiResponseDto.builder()
                    .success(false)
                    .error("AI 서버 연결 실패")
                    .detail(e.getMessage())
                    .build();

            return ResponseEntity.internalServerError().body(errorResponse);
        }
    }

    /**
     * AI 서버로 추천 요청 전달 (스트리밍)
     * @param requestDto AI 요청 DTO
     * @return SSE 스트리밍 응답
     */
    @Operation(summary = "AI 추천 요청 (스트리밍)", description = "AI 서버로 코디 추천 요청을 전달하고 실시간으로 응답을 스트리밍합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "스트리밍 시작"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "500", description = "AI 서버 연결 실패")
    })
    @PostMapping(value = "/request/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter forwardToAiServerStream(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Valid @RequestBody AiRequestDto requestDto) {

        log.info("AI 스트리밍 요청 받음: userId={}, sessionId={}", user.getUserId(), requestDto.getSessionId());

        SseEmitter emitter = new SseEmitter(600000L); // 10분 타임아웃으로 증가

        // 사용자 메시지 저장
        ChatSession chatSession = chatSessionService.getChatSessionEntityById(requestDto.getSessionId());
        ChatMessage userMessage = ChatMessage.builder()
                .chatSession(chatSession)
                .messageContent(requestDto.getMessage())
                .senderType(SenderType.User)
                .build();
        chatMessageService.createChatMessage(userMessage);

        // 비동기로 Kafka를 통한 AI 요청 및 스트리밍 처리
        CompletableFuture.runAsync(() -> {
            try {
                Map<String, Object> requestBody = convertToMap(requestDto, user);
                log.info("Kafka로 전송할 요청 데이터: {}", requestBody);

                Map<String, Object> response = kafkaAiService.forwardRequestViaKafka(requestBody);
                log.info("Kafka에서 응답 받음: {}", response);

                streamAiResponse(emitter, response, chatSession);

            } catch (Exception e) {
                log.error("AI 스트리밍 처리 중 오류", e);
                try {
                    emitter.send(SseEmitter.event()
                            .name("error")
                            .data("{\"error\": \"AI 서버 연결 실패\", \"detail\": \"" + e.getMessage() + "\"}"));
                    emitter.complete();
                } catch (Exception sendError) {
                    log.error("에러 응답 전송 실패", sendError);
                    emitter.completeWithError(sendError);
                }
            }
        });

        return emitter;
    }

    private void streamAiResponse(SseEmitter emitter, Map<String, Object> response, ChatSession chatSession) {
        try {
            log.info("스트리밍 응답 처리 시작");
            if (response.containsKey("data")) {
                Map<String, Object> data = (Map<String, Object>) response.get("data");
                String fullResponse = (String) data.get("full_response");
                log.info("Full response 길이: {}", fullResponse != null ? fullResponse.length() : 0);

                if (fullResponse != null && !fullResponse.isEmpty()) {
                    // 줄바꿈을 고려한 스트리밍
                    String[] lines = fullResponse.split("\\r?\\n");
                    log.info("총 라인 수: {}", lines.length);

                    for (int lineIndex = 0; lineIndex < lines.length; lineIndex++) {
                        String line = lines[lineIndex];

                        if (line.trim().isEmpty()) {
                            // 빈 줄은 바로 전송
                            try {
                                emitter.send(SseEmitter.event()
                                        .name("message")
                                        .data("{\"content\": \"\\n\", \"done\": false}"));
                                Thread.sleep(15);
                            } catch (Exception sendError) {
                                log.warn("빈 줄 전송 실패: {}", sendError.getMessage());
                                return;
                            }
                            continue;
                        }

                        // 각 줄을 단어 단위로 분할하여 스트리밍
                        String[] words = line.split("\\s+");
                        StringBuilder currentChunk = new StringBuilder();

                        for (int i = 0; i < words.length; i++) {
                            currentChunk.append(words[i]).append(" ");

                            // 3-4 단어마다 또는 문장 부호에서 청크 전송
                            if ((i + 1) % 3 == 0 ||
                                words[i].endsWith(".") || words[i].endsWith("!") ||
                                words[i].endsWith("?") || words[i].endsWith(",") ||
                                words[i].endsWith(":") || words[i].endsWith(";")) {

                                try {
                                    String jsonData = "{\"content\": \"" + escapeJson(currentChunk.toString()) + "\", \"done\": false}";
                                    emitter.send(SseEmitter.event()
                                            .name("message")
                                            .data(jsonData));
                                } catch (Exception sendError) {
                                    log.warn("청크 전송 실패 (클라이언트 연결 끊어짐): {}", sendError.getMessage());
                                    return;
                                }

                                currentChunk = new StringBuilder();
                                Thread.sleep(20); // 20ms 딜레이 (반절)
                            }
                        }

                        // 남은 텍스트 전송
                        if (currentChunk.length() > 0) {
                            try {
                                emitter.send(SseEmitter.event()
                                        .name("message")
                                        .data("{\"content\": \"" + escapeJson(currentChunk.toString()) + "\", \"done\": false}"));
                            } catch (Exception sendError) {
                                log.warn("라인 마지막 청크 전송 실패: {}", sendError.getMessage());
                                return;
                            }
                        }

                        // 라인 끝에 줄바꿈 추가 (마지막 라인 제외)
                        if (lineIndex < lines.length - 1) {
                            try {
                                emitter.send(SseEmitter.event()
                                        .name("message")
                                        .data("{\"content\": \"\\n\", \"done\": false}"));
                                Thread.sleep(15);
                            } catch (Exception sendError) {
                                log.warn("줄바꿈 전송 실패: {}", sendError.getMessage());
                                return;
                            }
                        }
                    }
                }

                // AI 메시지 DB에 저장
                String aiResponseContent = fullResponse != null ? fullResponse : "응답을 생성할 수 없습니다.";

                boolean hasOutfits = false;
                List<Map<String, Object>> outfitsList = null;
                Integer flag = null;

                if (response.containsKey("data")) {
                    Map<String, Object> responseData = (Map<String, Object>) response.get("data");

                    // flag 값 추출
                    if (responseData.containsKey("flag")) {
                        flag = (Integer) responseData.get("flag");
                        log.info("AI 응답에서 flag 값 추출: {}", flag);
                    } else {
                        log.info("AI 응답에 flag 값 없음. responseData 키들: {}", responseData.keySet());
                    }

                    if (responseData.containsKey("outfits") && responseData.get("outfits") != null) {
                        Object outfitsObj = responseData.get("outfits");
                        if (outfitsObj instanceof Map) {
                            Map<String, Object> outfitsMap = (Map<String, Object>) outfitsObj;
                            if (outfitsMap.containsKey("outfits") && outfitsMap.get("outfits") instanceof List) {
                                outfitsList = (List<Map<String, Object>>) outfitsMap.get("outfits");
                                hasOutfits = true;
                            }
                        } else if (outfitsObj instanceof List) {
                            outfitsList = (List<Map<String, Object>>) outfitsObj;
                            hasOutfits = true;
                        }
                    }
                }

                boolean isRecommendation = hasOutfits && (outfitsList != null && !outfitsList.isEmpty());

                ChatMessage aiMessage = ChatMessage.builder()
                        .chatSession(chatSession)
                        .messageContent(aiResponseContent)
                        .senderType(SenderType.AI)
                        .isRecommendation(isRecommendation)
                        .flag(flag)
                        .build();
                ChatMessage savedMessage = chatMessageService.createChatMessage(aiMessage);

                // outfits 데이터가 있으면 추천 아이템 저장
                if (hasOutfits && outfitsList != null) {
                    saveRecommendationsFromOutfits(savedMessage.getChatMessageId(), outfitsList);
                }

                // 완료 신호와 함께 구조화된 데이터 전송
                log.info("스트리밍 완료, complete 이벤트 전송");
                AiResponseDto responseDto = convertToResponseDto(response);

                // chatMessageId와 isRecommendation, flag 추가
                Map<String, Object> completeData = new HashMap<>();
                completeData.put("chatMessageId", savedMessage.getChatMessageId());
                completeData.put("isRecommendation", savedMessage.getIsRecommendation());
                completeData.put("flag", savedMessage.getFlag());
                completeData.put("response", responseDto);

                try {
                    emitter.send(SseEmitter.event()
                            .name("complete")
                            .data(completeData));
                } catch (Exception sendError) {
                    log.warn("완료 이벤트 전송 실패 (클라이언트 연결 끊어짐): {}", sendError.getMessage());
                    return;
                }
            }

            log.info("SSE 연결 종료");
            emitter.complete();

        } catch (Exception e) {
            log.error("스트리밍 전송 중 오류", e);
            emitter.completeWithError(e);
        }
    }

    private String escapeJson(String text) {
        return text.replace("\"", "\\\"")
                  .replace("\n", "\\n")
                  .replace("\r", "\\r")
                  .replace("\t", "\\t");
    }

    private Map<String, Object> convertToMap(AiRequestDto dto, User user) {
        Map<String, Object> map = new HashMap<>();
        map.put("user_id", user.getUserId());
        map.put("user_name", user.getName());
        map.put("chat_session_id", dto.getSessionId());
        map.put("message", dto.getMessage());
        map.put("occasion", dto.getOccasion());
        map.put("weather", dto.getWeather());
        map.put("season", dto.getSeason());

        // 대화 맥락을 위한 최근 대화 기록 포함 (최근 10개 메시지)
        try {
            List<ChatMessage> recentMessages = chatMessageService.getUserChatMessage(dto.getSessionId())
                .stream()
                .limit(10)
                .collect(Collectors.toList());

            List<Map<String, Object>> conversationHistory = recentMessages.stream()
                .map(msg -> {
                    Map<String, Object> msgMap = new HashMap<>();
                    msgMap.put("sender", msg.getSenderType().toString().toLowerCase());
                    msgMap.put("message", msg.getMessageContent());
                    msgMap.put("timestamp", msg.getCreatedAt().toString());
                    return msgMap;
                })
                .collect(Collectors.toList());

            map.put("conversation_history", conversationHistory);
            map.put("is_ongoing_conversation", !recentMessages.isEmpty());

        } catch (Exception e) {
            log.warn("대화 기록 조회 실패: {}", e.getMessage());
            map.put("conversation_history", new ArrayList<>());
            map.put("is_ongoing_conversation", false);
        }

        if (dto.getAdditionalData() != null) {
            map.putAll(dto.getAdditionalData());
        }

        return map;
    }

    private AiResponseDto convertToResponseDto(Map<String, Object> response) {
        AiResponseDto.AiResponseDtoBuilder builder = AiResponseDto.builder()
                .success(true);

        if (response.containsKey("data")) {
            Map<String, Object> data = (Map<String, Object>) response.get("data");

            if (data.containsKey("flag")) {
                builder.flag((Integer) data.get("flag"));
            }
            if (data.containsKey("full_response")) {
                builder.fullResponse((String) data.get("full_response"));
            }
            if (data.containsKey("message")) {
                builder.message((String) data.get("message"));
            }
            if (data.containsKey("image_paths")) {
                builder.imagePaths((List<String>) data.get("image_paths"));
            }
            if (data.containsKey("images_count")) {
                builder.imagesCount((Integer) data.get("images_count"));
            }
            if (data.containsKey("session_id")) {
                builder.sessionId((String) data.get("session_id"));
            }
            if (data.containsKey("outfits")) {
                log.info("AI 응답에서 추천 아이템 세트 발견: {}", data.get("outfits"));
            }

            builder.recommendationData(data);
        }

        return builder.build();
    }

    private void saveRecommendationsFromOutfits(Integer chatMessageId, List<Map<String, Object>> outfits) {
        try {
            log.info("추천 아이템 저장 시작: 메시지 ID = {}, outfits = {}", chatMessageId, outfits);

            ChatMessageResponseDto messageDto = chatMessageService.getMessageWithRecommendations(chatMessageId);
            String aiResponse = messageDto.getMessageContent() != null ? messageDto.getMessageContent() : "";

            log.info("AI 응답 메시지 내용: {}", aiResponse);

            List<SaveRecommendationRequestDto.RecommendationSetDto> sets = new ArrayList<>();

            for (int i = 0; i < outfits.size(); i++) {
                Map<String, Object> outfit = outfits.get(i);
                int setNumber = i + 1;

                List<SaveRecommendationRequestDto.RecommendationItemRequestDto> items = new ArrayList<>();

                String title = parseRecommendationTitle(aiResponse, setNumber);
                String description = parseRecommendationDescription(aiResponse, setNumber);
                String stylingTips = parseRecommendationStylingTips(aiResponse, setNumber);
                String tpoReason = parseRecommendationTpoReason(aiResponse, setNumber);

                if (outfit.containsKey("top")) {
                    Map<String, Object> top = (Map<String, Object>) outfit.get("top");
                    String categoryName = (String) top.get("category_name");
                    String color = (String) top.get("color");
                    String material = (String) top.get("material");

                    log.info("상의 원본 데이터 - category: {}, color: {}, material: {}", categoryName, color, material);
                    log.info("상의 전체 데이터: {}", top);

                    // 데이터셋 기준 검증 - 유효한 값만 기본값 설정
                    if (categoryName == null || categoryName.trim().isEmpty()) {
                        categoryName = "t-shirt";  // 데이터셋 카테고리
                        log.warn("상의 카테고리가 비어있어 기본값 't-shirt'로 설정");
                    } else {
                        // 유효한 데이터셋 카테고리인지 검증
                        String[] validCategories = {"coat", "jacket", "jumper", "cardigan", "blouse", "t-shirt", "sweater", "vest", "shirt", "onepiece(dress)", "onepiece(jumpsuite)"};
                        boolean isValid = false;
                        for (String valid : validCategories) {
                            if (valid.equals(categoryName)) {
                                isValid = true;
                                break;
                            }
                        }
                        if (!isValid) {
                            log.warn("유효하지 않은 상의 카테고리 '{}', 기본값 't-shirt'로 설정", categoryName);
                            categoryName = "t-shirt";
                        } else {
                            log.info("유효한 상의 카테고리 '{}' 사용", categoryName);
                        }
                    }

                    if (color == null || color.trim().isEmpty()) {
                        color = "White";  // 데이터셋 색상
                        log.warn("상의 색상이 비어있어 기본값 'White'로 설정");
                    } else {
                        // 유효한 데이터셋 색상인지 검증
                        String[] validColors = {"Black", "White", "Gray", "Red", "Orange", "Pink", "Yellow", "Brown", "Green", "Blue", "Purple", "Beige", "Mixed"};
                        boolean isValid = false;
                        for (String valid : validColors) {
                            if (valid.equals(color)) {
                                isValid = true;
                                break;
                            }
                        }
                        if (!isValid) {
                            log.warn("유효하지 않은 상의 색상 '{}', 기본값 'White'로 설정", color);
                            color = "White";
                        } else {
                            log.info("유효한 상의 색상 '{}' 사용", color);
                        }
                    }

                    if (material == null || material.trim().isEmpty()) {
                        material = "Cotton";  // 데이터셋 소재
                        log.warn("상의 소재가 비어있어 기본값 'Cotton'으로 설정");
                    } else {
                        // 유효한 데이터셋 소재인지 검증
                        String[] validMaterials = {"Cotton", "Hemp", "cellulose fiber Others", "Silk", "Wool", "protein fiber Others", "Viscos rayon", "regenerated fiber Others", "Polyester", "Nylon", "Polyurethane", "synthetic fiber Others"};
                        boolean isValid = false;
                        for (String valid : validMaterials) {
                            if (valid.equals(material)) {
                                isValid = true;
                                break;
                            }
                        }
                        if (!isValid) {
                            log.warn("유효하지 않은 상의 소재 '{}', 기본값 'Cotton'으로 설정", material);
                            material = "Cotton";
                        } else {
                            log.info("유효한 상의 소재 '{}' 사용", material);
                        }
                    }

                    String imageBase64 = getDummyImageBase64();
                    String compressedImage = ImageCompressor.compressBase64Image(imageBase64);

                    SaveRecommendationRequestDto.RecommendationItemRequestDto topItem =
                            SaveRecommendationRequestDto.RecommendationItemRequestDto.builder()
                                    .clothingType("상의")
                                    .categoryName(categoryName)
                                    .color(color)
                                    .material(material)
                                    .filename(String.format("%s_%s_%s.jpg", categoryName, color, material))
                                    .imageBase64(compressedImage)
                                    .build();
                    items.add(topItem);
                    log.info("상의 아이템 저장 완료: {}", topItem.getCategoryName());
                }

                if (outfit.containsKey("bottom")) {
                    Map<String, Object> bottom = (Map<String, Object>) outfit.get("bottom");
                    String categoryName = (String) bottom.get("category_name");
                    String color = (String) bottom.get("color");
                    String material = (String) bottom.get("material");

                    log.info("하의 원본 데이터 - category: {}, color: {}, material: {}", categoryName, color, material);
                    log.info("하의 전체 데이터: {}", bottom);

                    // 데이터셋 기준 검증 - 유효한 값만 기본값 설정
                    if (categoryName == null || categoryName.trim().isEmpty()) {
                        categoryName = "bottom";  // 데이터셋 하의 카테고리
                        log.warn("하의 카테고리가 비어있어 기본값 'bottom'으로 설정");
                    } else {
                        // 하의는 데이터셋에서 모두 "bottom"으로 통일
                        if (!"bottom".equals(categoryName)) {
                            log.warn("하의 카테고리 '{}', 데이터셋 기준 'bottom'으로 설정", categoryName);
                            categoryName = "bottom";
                        } else {
                            log.info("유효한 하의 카테고리 '{}' 사용", categoryName);
                        }
                    }

                    if (color == null || color.trim().isEmpty()) {
                        color = "Black";  // 데이터셋 색상
                        log.warn("하의 색상이 비어있어 기본값 'Black'으로 설정");
                    } else {
                        // 유효한 데이터셋 색상인지 검증
                        String[] validColors = {"Black", "White", "Gray", "Red", "Orange", "Pink", "Yellow", "Brown", "Green", "Blue", "Purple", "Beige", "Mixed"};
                        boolean isValid = false;
                        for (String valid : validColors) {
                            if (valid.equals(color)) {
                                isValid = true;
                                break;
                            }
                        }
                        if (!isValid) {
                            log.warn("유효하지 않은 하의 색상 '{}', 기본값 'Black'으로 설정", color);
                            color = "Black";
                        } else {
                            log.info("유효한 하의 색상 '{}' 사용", color);
                        }
                    }

                    if (material == null || material.trim().isEmpty()) {
                        material = "Cotton";  // 데이터셋 소재
                        log.warn("하의 소재가 비어있어 기본값 'Cotton'으로 설정");
                    } else {
                        // 유효한 데이터셋 소재인지 검증
                        String[] validMaterials = {"Cotton", "Hemp", "cellulose fiber Others", "Silk", "Wool", "protein fiber Others", "Viscos rayon", "regenerated fiber Others", "Polyester", "Nylon", "Polyurethane", "synthetic fiber Others"};
                        boolean isValid = false;
                        for (String valid : validMaterials) {
                            if (valid.equals(material)) {
                                isValid = true;
                                break;
                            }
                        }
                        if (!isValid) {
                            log.warn("유효하지 않은 하의 소재 '{}', 기본값 'Cotton'으로 설정", material);
                            material = "Cotton";
                        } else {
                            log.info("유효한 하의 소재 '{}' 사용", material);
                        }
                    }

                    String imageBase64 = getDummyImageBase64();
                    String compressedImage = ImageCompressor.compressBase64Image(imageBase64);

                    SaveRecommendationRequestDto.RecommendationItemRequestDto bottomItem =
                            SaveRecommendationRequestDto.RecommendationItemRequestDto.builder()
                                    .clothingType("하의")
                                    .categoryName(categoryName)
                                    .color(color)
                                    .material(material)
                                    .filename(String.format("%s_%s_%s.jpg", categoryName, color, material))
                                    .imageBase64(compressedImage)
                                    .build();
                    items.add(bottomItem);
                    log.info("하의 아이템 저장 완료: {}", bottomItem.getCategoryName());
                }

                SaveRecommendationRequestDto.RecommendationSetDto setDto =
                        SaveRecommendationRequestDto.RecommendationSetDto.builder()
                                .setNumber(setNumber)
                                .title(title)
                                .description(description)
                                .stylingTips(stylingTips)
                                .tpoReason(tpoReason)
                                .items(items)
                                .build();
                sets.add(setDto);
            }

            SaveRecommendationRequestDto requestDto = SaveRecommendationRequestDto.builder()
                    .chatMessageId(chatMessageId)
                    .sets(sets)
                    .build();

            chatMessageService.saveRecommendations(requestDto);
            log.info("추천 아이템 저장 완료");

        } catch (Exception e) {
            log.error("추천 아이템 저장 실패", e);
        }
    }

    private String parseRecommendationTitle(String aiResponse, int setNumber) {
        String pattern = setNumber + "\\.(\\s*)([^\\n]+?)(?=\\n|$)";
        java.util.regex.Pattern p = java.util.regex.Pattern.compile(pattern);
        java.util.regex.Matcher m = p.matcher(aiResponse);
        if (m.find()) {
            String title = m.group(2).trim();
            log.info("파싱된 제목 (세트 {}): {}", setNumber, title);
            return setNumber + ". " + title;
        }
        return "추천 " + setNumber;
    }

    private String parseRecommendationDescription(String aiResponse, int setNumber) {
        String titlePattern = setNumber + "\\.\\s*[^\\n]+\\n";
        String descEndPattern = "(구성 아이템:|스타일링 팁:|$)";

        java.util.regex.Pattern p = java.util.regex.Pattern.compile(
            titlePattern + "([\\s\\S]*?)(?=" + descEndPattern + ")",
            java.util.regex.Pattern.DOTALL
        );
        java.util.regex.Matcher m = p.matcher(aiResponse);
        if (m.find()) {
            String description = m.group(1).trim();
            log.info("파싱된 설명 (세트 {}): {}", setNumber, description);
            return description;
        }
        return "세트 " + setNumber;
    }

    private String parseRecommendationStylingTips(String aiResponse, int setNumber) {
        String sectionPattern = setNumber + "\\.([\\s\\S]*?)스타일링 팁[:\\s]*([^\\n]+(?:\\n(?!TPO 적합성:|---|\\" + (setNumber + 1) + "\\.).*?)*)";
        java.util.regex.Pattern p = java.util.regex.Pattern.compile(sectionPattern);
        java.util.regex.Matcher m = p.matcher(aiResponse);
        if (m.find()) {
            String tips = m.group(2).trim();
            log.info("파싱된 스타일링 팁 (세트 {}): {}", setNumber, tips);
            return tips;
        }
        return "";
    }

    private String parseRecommendationTpoReason(String aiResponse, int setNumber) {
        String sectionPattern = setNumber + "\\.([\\s\\S]*?)TPO 적합성[:\\s]*([^\\n]+(?:\\n(?!---|\\" + (setNumber + 1) + "\\.).*?)*)";
        java.util.regex.Pattern p = java.util.regex.Pattern.compile(sectionPattern);
        java.util.regex.Matcher m = p.matcher(aiResponse);
        if (m.find()) {
            String tpo = m.group(2).trim();
            log.info("파싱된 TPO 적합성 (세트 {}): {}", setNumber, tpo);
            return tpo;
        }
        return "";
    }

    private String getDummyImageBase64() {
        return "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAQ4B4ADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwCO";
    }
}