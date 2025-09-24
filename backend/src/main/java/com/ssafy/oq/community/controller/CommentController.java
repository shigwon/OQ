package com.ssafy.oq.community.controller;

import com.ssafy.oq.community.dto.CommentRequestDto;
import com.ssafy.oq.community.dto.CommentResponseDto;
import com.ssafy.oq.community.dto.LikeRequestDto;
import com.ssafy.oq.community.service.CommentService;
import com.ssafy.oq.user.entity.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/community/posts/{postId}/comments")
@RequiredArgsConstructor
@Tag(name = "Comment", description = "댓글 API")
public class CommentController {

    private final CommentService commentService;

    @Operation(summary = "댓글 작성", description = "게시글에 댓글을 작성합니다.")
    @PostMapping
    public ResponseEntity<CommentResponseDto> createComment(
            @PathVariable Long postId,
            @Valid @RequestBody CommentRequestDto requestDto,
            @AuthenticationPrincipal User user) {
        CommentResponseDto response = commentService.createComment(postId, requestDto, user.getUserId());
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "댓글 목록 조회", description = "게시글의 댓글 목록을 조회합니다. (대댓글 포함)")
    @GetMapping
    public ResponseEntity<List<CommentResponseDto>> getCommentsByPostId(
            @PathVariable Long postId,
            @AuthenticationPrincipal User user) {
        Integer userId = user != null ? user.getUserId() : null;
        List<CommentResponseDto> response = commentService.getCommentsByPostId(postId, userId);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "댓글 페이지네이션 조회", description = "게시글의 댓글을 페이지네이션으로 조회합니다.")
    @GetMapping("/page")
    public ResponseEntity<Page<CommentResponseDto>> getCommentsByPostIdWithPagination(
            @PathVariable Long postId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal User user) {
        Integer userId = user != null ? user.getUserId() : null;
        Page<CommentResponseDto> response = commentService.getCommentsByPostId(postId, page, size, userId);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "댓글 수정", description = "댓글을 수정합니다.")
    @PutMapping("/{commentId}")
    public ResponseEntity<CommentResponseDto> updateComment(
            @PathVariable Long postId,
            @PathVariable Long commentId,
            @Valid @RequestBody CommentRequestDto requestDto,
            @AuthenticationPrincipal User user) {
        CommentResponseDto response = commentService.updateComment(commentId, requestDto, user.getUserId());
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "댓글 삭제", description = "댓글을 삭제합니다.")
    @DeleteMapping("/{commentId}")
    public ResponseEntity<Void> deleteComment(
            @PathVariable Long postId,
            @PathVariable Long commentId,
            @AuthenticationPrincipal User user) {
        commentService.deleteComment(commentId, user.getUserId());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "댓글 좋아요/싫어요", description = "댓글에 좋아요 또는 싫어요를 누릅니다.")
    @PostMapping("/{commentId}/like")
    public ResponseEntity<Void> toggleCommentLike(
            @PathVariable Long postId,
            @PathVariable Long commentId,
            @Valid @RequestBody LikeRequestDto requestDto,
            @AuthenticationPrincipal User user) {
        commentService.toggleCommentLike(commentId, requestDto, user.getUserId());
        return ResponseEntity.ok().build();
    }
}