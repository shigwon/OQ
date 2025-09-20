package com.ssafy.oq.ai.controller;

import com.ssafy.oq.ai.dto.AiRequestDto;
import com.ssafy.oq.ai.dto.AiResponseDto;
import com.ssafy.oq.ai.service.AiService;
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
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Tag(name = "AI Service", description = "AI 추천 서비스 API")
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
@Slf4j
public class AiController {

    private final AiService aiService;
    private final ChatMessageService chatMessageService;
    private final ChatSessionService chatSessionService;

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
        log.info("AI 요청 받음: userId={}, sessionId={}", user.getUserId(), requestDto.getSessionId());
        ChatSession chatSession = chatSessionService.getChatSessionEntityById(requestDto.getSessionId());
        ChatMessage chatMessage = ChatMessage.builder()
                .chatSession(chatSession)
                .messageContent(requestDto.getMessage())
                .senderType(SenderType.User)
                .build();
        chatMessageService.createChatMessage(chatMessage);
        try {
            // DTO를 Map으로 변환하여 기존 서비스 호출
            Map<String, Object> requestBody = convertToMap(requestDto, user);
            log.info("AI 서버로 전송할 요청 데이터: {}", requestBody);

            Map<String, Object> response = aiService.forwardRequest(requestBody);
            log.info("AI 서버 응답 받음: {}", response);

            // 응답을 DTO로 변환
            AiResponseDto responseDto = convertToResponseDto(response);
            log.info("변환된 응답 DTO: {}", responseDto);

            return ResponseEntity.ok(responseDto);
        } catch (Exception e) {
            log.error("AI 서버 요청 실패", e);

            AiResponseDto errorResponse = AiResponseDto.builder()
                    .success(false)
                    .error("AI 서버 연결 실패")
                    .detail(e.getMessage())
                    .build();

            return ResponseEntity.internalServerError().body(errorResponse);
        }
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
}