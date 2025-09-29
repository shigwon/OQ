package com.ssafy.oq.community.dto;

import com.ssafy.oq.community.entity.CommunityPost;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CommunityPostResponseDto {

    private Long postId;
    private String title;
    private String content;
    private String imageUrl;
    private Integer likeCount;
    private Integer dislikeCount;
    private Integer commentCount;
    private Integer viewCount;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private UserSummaryDto user;
    private Boolean isLiked;
    private Boolean isDisliked;

    public static CommunityPostResponseDto from(CommunityPost post) {
        return CommunityPostResponseDto.builder()
                .postId(post.getPostId())
                .title(post.getTitle())
                .content(post.getContent())
                .imageUrl(post.getImageUrl())
                .likeCount(post.getLikeCount())
                .dislikeCount(post.getDislikeCount())
                .commentCount(post.getCommentCount())
                .viewCount(post.getViewCount())
                .createdAt(post.getCreatedAt())
                .updatedAt(post.getUpdatedAt())
                .user(UserSummaryDto.from(post.getUser()))
                .build();
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class UserSummaryDto {
        private Integer userId;
        private String nickName;
        private String modelImg;

        public static UserSummaryDto from(com.ssafy.oq.user.entity.User user) {
            return UserSummaryDto.builder()
                    .userId(user.getUserId())
                    .nickName(user.getNickName())
                    .modelImg(user.getModelImg())
                    .build();
        }
    }
}