package com.ssafy.oq.image.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Schema(description = "성별 요청 DTO")
public class GenderRequestDto {

    @Schema(description = "성별 (Male 또는 Female)", example = "Male", required = true)
    @NotBlank(message = "성별은 필수 입력값입니다.")
    @Pattern(regexp = "^(Male|Female)$", message = "성별은 Male 또는 Female이어야 합니다.")
    private String gender;
}