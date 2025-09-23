package com.ssafy.oq.community.controller;

import com.ssafy.oq.community.dto.CommunityPostRequestDto;
import com.ssafy.oq.community.dto.CommunityPostResponseDto;
import com.ssafy.oq.community.dto.LikeRequestDto;
import com.ssafy.oq.community.service.CommunityPostService;
import com.ssafy.oq.user.entity.User;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/community/posts")
@RequiredArgsConstructor
@Tag(name = "Community Post", description = "커뮤니티 게시글 API")
public class CommunityPostController {

    private final CommunityPostService communityPostService;

    @Operation(summary = "게시글 작성", description = "새로운 커뮤니티 게시글을 작성합니다.")
    @PostMapping
    public ResponseEntity<CommunityPostResponseDto> createPost(
            @Valid @RequestBody CommunityPostRequestDto requestDto,
            @AuthenticationPrincipal User user) {
        CommunityPostResponseDto response = communityPostService.createPost(requestDto, user.getUserId());
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "게시글 목록 조회", description = "커뮤니티 게시글 목록을 페이지네이션으로 조회합니다.")
    @GetMapping
    public ResponseEntity<Page<CommunityPostResponseDto>> getAllPosts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal User user) {
        Integer userId = user != null ? user.getUserId() : null;
        Page<CommunityPostResponseDto> response = communityPostService.getAllPosts(page, size, userId);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "게시글 상세 조회", description = "게시글 ID로 상세 정보를 조회합니다.")
    @GetMapping("/{postId}")
    public ResponseEntity<CommunityPostResponseDto> getPostById(
            @PathVariable Long postId,
            @AuthenticationPrincipal User user) {
        Integer userId = user != null ? user.getUserId() : null;
        CommunityPostResponseDto response = communityPostService.getPostById(postId, userId);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "조회수 증가", description = "게시글의 조회수를 증가시킵니다.")
    @PostMapping("/{postId}/view")
    public ResponseEntity<Void> incrementViewCount(@PathVariable Long postId) {
        communityPostService.incrementViewCount(postId);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "사용자별 게시글 조회", description = "특정 사용자가 작성한 게시글을 조회합니다.")
    @GetMapping("/user/{userId}")
    public ResponseEntity<Page<CommunityPostResponseDto>> getPostsByUserId(
            @PathVariable Integer userId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal User user) {
        Integer currentUserId = user != null ? user.getUserId() : null;
        Page<CommunityPostResponseDto> response = communityPostService.getPostsByUserId(userId, page, size, currentUserId);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "게시글 검색", description = "제목이나 내용으로 게시글을 검색합니다.")
    @GetMapping("/search")
    public ResponseEntity<Page<CommunityPostResponseDto>> searchPosts(
            @RequestParam String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal User user) {
        Integer userId = user != null ? user.getUserId() : null;
        Page<CommunityPostResponseDto> response = communityPostService.searchPosts(keyword, page, size, userId);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "게시글 수정", description = "게시글을 수정합니다.")
    @PutMapping("/{postId}")
    public ResponseEntity<CommunityPostResponseDto> updatePost(
            @PathVariable Long postId,
            @Valid @RequestBody CommunityPostRequestDto requestDto,
            @AuthenticationPrincipal User user) {
        CommunityPostResponseDto response = communityPostService.updatePost(postId, requestDto, user.getUserId());
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "게시글 삭제", description = "게시글을 삭제합니다.")
    @DeleteMapping("/{postId}")
    public ResponseEntity<Void> deletePost(
            @PathVariable Long postId,
            @AuthenticationPrincipal User user) {
        communityPostService.deletePost(postId, user.getUserId());
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "게시글 좋아요/싫어요", description = "게시글에 좋아요 또는 싫어요를 누릅니다.")
    @PostMapping("/{postId}/like")
    public ResponseEntity<Void> toggleLike(
            @PathVariable Long postId,
            @Valid @RequestBody LikeRequestDto requestDto,
            @AuthenticationPrincipal User user) {
        communityPostService.toggleLike(postId, requestDto, user.getUserId());
        return ResponseEntity.ok().build();
    }
}