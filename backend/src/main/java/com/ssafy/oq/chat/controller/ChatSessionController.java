package com.ssafy.oq.chat.controller;


import com.ssafy.oq.chat.dto.ChatSessionResponseDto;
import com.ssafy.oq.chat.dto.UpdateSessionTitleDto;
import com.ssafy.oq.chat.entity.ChatSession;
import com.ssafy.oq.chat.service.ChatSessionService;
import com.ssafy.oq.user.entity.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import jakarta.validation.Valid;
import java.util.List;

@Tag(name = "Chat Session", description = "채팅 세션 관리 API")
@RestController
@RequestMapping("/api/chat-sessions")
@RequiredArgsConstructor
@Slf4j
public class ChatSessionController {

    private final ChatSessionService chatSessionService;

    /**
     * 채팅 세션 목록 조회
     * @param user 인증된 사용자
     * @return 사용자의 채팅 세션 목록
     */
    @Operation(summary = "채팅 세션 목록 조회", description = "현재 사용자의 모든 채팅 세션 목록을 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @GetMapping
    public ResponseEntity<List<ChatSessionResponseDto>> getChatSessionList(
            @Parameter(hidden = true) @AuthenticationPrincipal User user) {

        log.info("채팅 세션 목록 조회 요청: userId={}", user.getUserId());

        try {
            List<ChatSession> chatSessions = chatSessionService.getChatSessionList(user);
            List<ChatSessionResponseDto> responseDtos = chatSessions.stream()
                .map(session -> ChatSessionResponseDto.builder()
                    .chatSessionId(session.getChatSessionId())
                    .userId(session.getUser().getUserId())
                    .chatSessionTitle(session.getSessionTitle())
                    .isActive(session.getIsActive())
                    .createdAt(session.getCreatedAt())
                    .updatedAt(session.getUpdatedAt())
                    .build())
                .toList();
            log.info("채팅 세션 목록 조회 성공: userId={}, count={}", user.getUserId(), responseDtos.size());
            return ResponseEntity.ok(responseDtos);
        } catch (Exception e) {
            log.error("채팅 세션 목록 조회 실패: userId={}", user.getUserId(), e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * 새 채팅 세션 생성
     * @param user 인증된 사용자
     * @return 생성된 채팅 세션 정보
     */
    @Operation(summary = "채팅 세션 생성", description = "새로운 채팅 세션을 생성합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "세션 생성 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @PostMapping
    public ResponseEntity<ChatSessionResponseDto> createChatSession(
            @Parameter(hidden = true) @AuthenticationPrincipal User user) {

        log.info("채팅 세션 생성 요청: userId={}", user.getUserId());

        try {
            ChatSessionResponseDto response = chatSessionService.createChatSession(user);
            log.info("채팅 세션 생성 성공: userId={}, sessionId={}", user.getUserId(), response.getChatSessionId());
            return ResponseEntity.status(HttpStatus.CREATED).body(response);
        } catch (Exception e) {
            log.error("채팅 세션 생성 실패: userId={}", user.getUserId(), e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * 채팅 세션 상세 조회
     * @param user 인증된 사용자
     * @param sessionId 채팅 세션 ID
     * @return 채팅 세션 상세 정보
     */
    @Operation(summary = "채팅 세션 상세 조회", description = "특정 채팅 세션의 상세 정보를 조회합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "404", description = "세션을 찾을 수 없음"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @GetMapping("/{sessionId}")
    public ResponseEntity<ChatSessionResponseDto> getChatSessionById(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "채팅 세션 ID") @PathVariable Integer sessionId) {

        log.info("채팅 세션 상세 조회 요청: userId={}, sessionId={}", user.getUserId(), sessionId);

        try {
            ChatSessionResponseDto response = chatSessionService.getChatSessionById(sessionId);
            log.info("채팅 세션 상세 조회 성공: userId={}, sessionId={}", user.getUserId(), sessionId);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            log.error("채팅 세션 상세 조회 실패: userId={}, sessionId={}", user.getUserId(), sessionId, e);
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            log.error("채팅 세션 상세 조회 오류: userId={}, sessionId={}", user.getUserId(), sessionId, e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * 채팅 세션 삭제
     * @param user 인증된 사용자
     * @param sessionId 채팅 세션 ID
     */
    @Operation(summary = "채팅 세션 삭제", description = "자신이 소유한 채팅 세션을 삭제합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "삭제 성공"),
            @ApiResponse(responseCode = "404", description = "세션을 찾을 수 없음"),
            @ApiResponse(responseCode = "403", description = "삭제 권한 없음"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @DeleteMapping("/{sessionId}")
    public ResponseEntity<Void> deleteChatSession(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "채팅 세션 ID") @PathVariable Integer sessionId) {

        log.info("채팅 세션 삭제 요청: userId={}, sessionId={}", user.getUserId(), sessionId);

        try {
            chatSessionService.deleteChatSession(sessionId, user);
            log.info("채팅 세션 삭제 성공: userId={}, sessionId={}", user.getUserId(), sessionId);
            return ResponseEntity.noContent().build();
        } catch (RuntimeException e) {
            log.error("채팅 세션 삭제 실패: userId={}, sessionId={}", user.getUserId(), sessionId, e);

            if (e.getMessage().contains("찾을 수 없습니다")) {
                return ResponseEntity.notFound().build();
            } else if (e.getMessage().contains("권한이 없습니다")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            } else {
                return ResponseEntity.internalServerError().build();
            }
        } catch (Exception e) {
            log.error("채팅 세션 삭제 오류: userId={}, sessionId={}", user.getUserId(), sessionId, e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * 채팅 세션 제목 수정
     * @param user 인증된 사용자
     * @param sessionId 채팅 세션 ID
     * @param updateDto 제목 수정 요청 DTO
     * @return 수정된 채팅 세션 정보
     */
    @Operation(summary = "채팅 세션 제목 수정", description = "채팅 세션의 제목을 수정합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "수정 성공"),
            @ApiResponse(responseCode = "404", description = "세션을 찾을 수 없음"),
            @ApiResponse(responseCode = "403", description = "수정 권한 없음"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @PutMapping("/{sessionId}/title")
    public ResponseEntity<ChatSessionResponseDto> updateSessionTitle(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "채팅 세션 ID") @PathVariable Integer sessionId,
            @Valid @RequestBody UpdateSessionTitleDto updateDto) {

        log.info("채팅 세션 제목 수정 요청: userId={}, sessionId={}, newTitle={}",
                user.getUserId(), sessionId, updateDto.getTitle());

        try {
            ChatSessionResponseDto response = chatSessionService.updateSessionTitle(sessionId, user, updateDto.getTitle());
            log.info("채팅 세션 제목 수정 성공: userId={}, sessionId={}", user.getUserId(), sessionId);
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            log.error("채팅 세션 제목 수정 실패: userId={}, sessionId={}", user.getUserId(), sessionId, e);

            if (e.getMessage().contains("찾을 수 없습니다")) {
                return ResponseEntity.notFound().build();
            } else if (e.getMessage().contains("권한이 없습니다")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            } else {
                return ResponseEntity.badRequest().build();
            }
        } catch (Exception e) {
            log.error("채팅 세션 제목 수정 오류: userId={}, sessionId={}", user.getUserId(), sessionId, e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * 채팅 세션 제목 자동 생성
     * @param user 인증된 사용자
     * @param sessionId 채팅 세션 ID
     * @return 자동 생성된 제목이 반영된 채팅 세션 정보
     */
    @Operation(summary = "채팅 세션 제목 자동 생성", description = "AI를 사용하여 채팅 내용을 기반으로 제목을 자동 생성합니다.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "제목 생성 성공"),
            @ApiResponse(responseCode = "404", description = "세션을 찾을 수 없음"),
            @ApiResponse(responseCode = "403", description = "권한 없음"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    @PostMapping("/{sessionId}/auto-title")
    public ResponseEntity<ChatSessionResponseDto> generateSessionTitle(
            @Parameter(hidden = true) @AuthenticationPrincipal User user,
            @Parameter(description = "채팅 세션 ID") @PathVariable Integer sessionId) {

        log.info("채팅 세션 제목 자동 생성 요청: userId={}, sessionId={}", user.getUserId(), sessionId);

        try {
            ChatSessionResponseDto response = chatSessionService.generateSessionTitle(sessionId, user);
            log.info("채팅 세션 제목 자동 생성 성공: userId={}, sessionId={}, generatedTitle={}",
                    user.getUserId(), sessionId, response.getChatSessionTitle());
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            log.error("채팅 세션 제목 자동 생성 실패: userId={}, sessionId={}", user.getUserId(), sessionId, e);

            if (e.getMessage().contains("찾을 수 없습니다")) {
                return ResponseEntity.notFound().build();
            } else if (e.getMessage().contains("권한이 없습니다")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            } else {
                return ResponseEntity.badRequest().build();
            }
        } catch (Exception e) {
            log.error("채팅 세션 제목 자동 생성 오류: userId={}, sessionId={}", user.getUserId(), sessionId, e);
            return ResponseEntity.internalServerError().build();
        }
    }
}
