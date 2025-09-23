package com.ssafy.oq.community.dto;

import com.ssafy.oq.community.entity.Comment;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommentResponseDto {

    private Long commentId;
    private String content;
    private String imageUrl;
    private Integer likeCount;
    private Integer dislikeCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private CommunityPostResponseDto.UserSummaryDto user;
    private Long parentCommentId;
    private List<CommentResponseDto> replies;
    private Boolean isLiked;
    private Boolean isDisliked;

    public static CommentResponseDto from(Comment comment) {
        return CommentResponseDto.builder()
                .commentId(comment.getCommentId())
                .content(comment.getContent())
                .imageUrl(comment.getImageUrl())
                .likeCount(comment.getLikeCount())
                .dislikeCount(comment.getDislikeCount())
                .createdAt(comment.getCreatedAt())
                .updatedAt(comment.getUpdatedAt())
                .user(CommunityPostResponseDto.UserSummaryDto.from(comment.getUser()))
                .parentCommentId(comment.getParentComment() != null ? comment.getParentComment().getCommentId() : null)
                .replies(comment.getReplies().stream()
                        .map(CommentResponseDto::from)
                        .collect(Collectors.toList()))
                .build();
    }
}