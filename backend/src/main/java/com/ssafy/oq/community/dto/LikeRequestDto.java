package com.ssafy.oq.community.dto;

import com.ssafy.oq.community.entity.PostLike;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LikeRequestDto {

    @NotNull(message = "좋아요/싫어요 타입은 필수입니다.")
    private PostLike.LikeType likeType;
}