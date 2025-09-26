package com.ssafy.oq.user.controller;

import com.ssafy.oq.image.service.ImageUploadService;
import com.ssafy.oq.user.dto.*;
import com.ssafy.oq.user.entity.User;
import com.ssafy.oq.user.exception.DuplicateUserException;
import com.ssafy.oq.user.service.EmailService;
import com.ssafy.oq.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "User", description = "사용자 관리 API")
public class UserController {
    
    private final UserService userService;
    private final EmailService emailService;
    private final ImageUploadService imageUploadService;
    
    @PostMapping("/signup")
    @Operation(summary = "회원가입", description = "새로운 사용자를 등록합니다. 이메일 인증이 필요합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "회원가입 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "409", description = "중복된 사용자 정보")
    })
    public ResponseEntity<UserResponseDto> signUp(@Valid @RequestBody SignUpRequestDto signUpRequestDto) {
        log.info("회원가입 요청: {}", signUpRequestDto.getLoginId());
        
        if (!signUpRequestDto.getPassword().equals(signUpRequestDto.getPasswordConfirm())) {
            throw new IllegalArgumentException("비밀번호가 일치하지 않습니다.");
        }
        
        UserResponseDto userResponse = userService.signUpUser(signUpRequestDto);
        return ResponseEntity.status(HttpStatus.CREATED).body(userResponse);
    }
    
    @PostMapping("/login")
    @Operation(summary = "로그인", description = "사용자 인증 후 JWT 토큰을 발급합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "로그인 성공"),
            @ApiResponse(responseCode = "401", description = "인증 실패")
    })
    public ResponseEntity<LoginResponseDto> login(@Valid @RequestBody LoginRequestDto loginRequestDto) {
        log.info("로그인 요청: {}", loginRequestDto.getLoginId());
        LoginResponseDto loginResponse = userService.loginUser(loginRequestDto);
        return ResponseEntity.ok(loginResponse);
    }
    
    @PostMapping("/email/send")
    @Operation(summary = "이메일 인증 코드 발송", description = "용도에 따른 이메일 인증 코드를 발송합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "이메일 발송 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 이메일 형식")
    })
    public ResponseEntity<String> sendVerificationEmail(
            @RequestParam String email,
            @RequestParam(defaultValue = "SIGNUP") String type) {
        log.info("이메일 인증 코드 발송 요청: email={}, type={}", email, type);

        EmailService.EmailPurpose purpose;
        try {
            purpose = EmailService.EmailPurpose.valueOf(type.toUpperCase());
        } catch (IllegalArgumentException e) {
            purpose = EmailService.EmailPurpose.SIGNUP;
        }

        emailService.sendVerificationEmailWithPurpose(email, purpose);

        return ResponseEntity.ok("인증 코드가 이메일로 발송되었습니다.");
    }
    
    @PostMapping("/email/verify")
    @Operation(summary = "이메일 인증", description = "발송된 인증 코드로 이메일을 인증합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "이메일 인증 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 인증 코드"),
            @ApiResponse(responseCode = "410", description = "만료된 인증 코드")
    })
    public ResponseEntity<String> verifyEmail(@Valid @RequestBody EmailVerificationRequestDto verificationRequestDto) {
        log.info("이메일 인증 요청: {}", verificationRequestDto.getEmail());
        emailService.verifyEmailByCode(verificationRequestDto.getVerificationCode());
        return ResponseEntity.ok("이메일 인증이 완료되었습니다.");
    }

    @GetMapping("/check-nickname")
    @Operation(summary = "닉네임 중복 검사", description = "닉네임이 이미 사용 중인지 확인합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "사용 가능한 닉네임"),
            @ApiResponse(responseCode = "409", description = "이미 사용 중인 닉네임")
    })
    public ResponseEntity<Map<String, String>> checkNickname(@RequestParam String nickname) {
        log.info("닉네임 중복 검사 요청: {}", nickname);

        try {
            userService.validateNicknameDuplicate(nickname);
            Map<String, String> response = new HashMap<>();
            response.put("message", "사용 가능한 닉네임입니다.");
            return ResponseEntity.ok(response);
        } catch (DuplicateUserException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "DUPLICATE_NICKNAME");
            error.put("message", "이미 사용 중인 닉네임입니다.");
            return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
        }
    }

    @GetMapping("/check-loginid")
    @Operation(summary = "로그인 ID 중복 검사", description = "로그인 ID가 이미 사용 중인지 확인합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "사용 가능한 아이디"),
            @ApiResponse(responseCode = "409", description = "이미 사용 중인 아이디")
    })
    public ResponseEntity<Map<String, String>> checkLoginId(@RequestParam String loginId) {
        log.info("로그인 ID 중복 검사 요청: {}", loginId);

        try {
            userService.validateLoginIdDuplicate(loginId);
            Map<String, String> response = new HashMap<>();
            response.put("message", "사용 가능한 아이디입니다.");
            return ResponseEntity.ok(response);
        } catch (DuplicateUserException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "DUPLICATE_LOGINID");
            error.put("message", "이미 사용 중인 아이디입니다.");
            return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
        }
    }

    @GetMapping("/check-email")
    @Operation(summary = "이메일 중복 검사", description = "이메일이 이미 사용 중인지 확인합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "사용 가능한 이메일"),
            @ApiResponse(responseCode = "409", description = "이미 사용 중인 이메일")
    })
    public ResponseEntity<Map<String, String>> checkEmail(@RequestParam String email) {
        log.info("이메일 중복 검사 요청: {}", email);

        try {
            userService.validateEmailDuplicate(email);
            Map<String, String> response = new HashMap<>();
            response.put("message", "사용 가능한 이메일입니다.");
            return ResponseEntity.ok(response);
        } catch (DuplicateUserException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "DUPLICATE_EMAIL");
            error.put("message", "이미 사용 중인 이메일입니다.");
            return ResponseEntity.status(HttpStatus.CONFLICT).body(error);
        }
    }

    @GetMapping("/me")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "내 정보 조회", description = "현재 로그인한 사용자의 정보를 조회합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자")
    })
    public ResponseEntity<UserResponseDto> getMyInfo(@AuthenticationPrincipal User user) {
        log.info("내 정보 조회 요청: {}", user.getLoginId());
        UserResponseDto userResponse = UserResponseDto.fromEntity(user);
        
        // 모델 이미지 URL 처리 (현재는 원본 URL 유지)
        if (userResponse.getModelImg() != null && !userResponse.getModelImg().isEmpty()) {
            String publicUrl = imageUploadService.createPublicAccessibleUrl(userResponse.getModelImg());
            userResponse.setModelImg(publicUrl);
        }
        
        return ResponseEntity.ok(userResponse);
    }
    
    @GetMapping("/{userId}")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "사용자 정보 조회", description = "특정 사용자의 정보를 조회합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "조회 성공"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자"),
            @ApiResponse(responseCode = "404", description = "사용자를 찾을 수 없음")
    })
    public ResponseEntity<UserResponseDto> getUserInfo(
            @Parameter(description = "사용자 ID") @PathVariable Integer userId) {
        log.info("사용자 정보 조회 요청: userId={}", userId);
        UserResponseDto userResponse = userService.getUserByUserId(userId);
        return ResponseEntity.ok(userResponse);
    }
    
    @PutMapping("/me")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "내 정보 수정", description = "현재 로그인한 사용자의 정보를 수정합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "수정 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자"),
            @ApiResponse(responseCode = "409", description = "중복된 닉네임")
    })
    public ResponseEntity<UserResponseDto> updateMyInfo(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody UpdateUserRequestDto updateRequestDto) {
        log.info("내 정보 수정 요청: {}", user.getLoginId());
        
        if (updateRequestDto.getNewPassword() != null && 
            !updateRequestDto.getNewPassword().equals(updateRequestDto.getConfirmNewPassword())) {
            throw new IllegalArgumentException("새 비밀번호가 일치하지 않습니다.");
        }
        
        UserResponseDto userResponse = userService.updateUser(user.getLoginId(), updateRequestDto);
        return ResponseEntity.ok(userResponse);
    }
    
    @DeleteMapping("/me")
    @SecurityRequirement(name = "JWT")
    @Operation(summary = "회원 탈퇴", description = "현재 로그인한 사용자의 계정을 삭제합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "탈퇴 성공"),
            @ApiResponse(responseCode = "401", description = "인증되지 않은 사용자"),
            @ApiResponse(responseCode = "403", description = "비밀번호 불일치")
    })
    public ResponseEntity<Void> deleteMyAccount(
            @AuthenticationPrincipal User user,
            @RequestParam String password) {
        log.info("회원 탈퇴 요청: {}", user.getLoginId());
        userService.deleteUser(user.getLoginId());
        return ResponseEntity.noContent().build();
    }
    
    @PostMapping("/find-id")
    @Operation(summary = "아이디 찾기", description = "이름과 이메일 인증을 통해 아이디를 찾습니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "아이디 찾기 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "404", description = "사용자를 찾을 수 없음"),
            @ApiResponse(responseCode = "410", description = "만료된 인증 코드")
    })
    public ResponseEntity<FindIdResponseDto> findUserId(@Valid @RequestBody FindIdRequestDto findIdRequestDto) {
        log.info("아이디 찾기 요청: name={}, email={}", findIdRequestDto.getName(), findIdRequestDto.getEmail());
        FindIdResponseDto response = userService.findLoginId(findIdRequestDto);
        return ResponseEntity.ok(response);
    }
    
    @PostMapping("/reset-password")
    @Operation(summary = "비밀번호 초기화", description = "아이디, 이름, 이메일 인증을 통해 비밀번호를 재설정합니다.")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "비밀번호 초기화 성공"),
            @ApiResponse(responseCode = "400", description = "잘못된 요청 데이터"),
            @ApiResponse(responseCode = "404", description = "사용자를 찾을 수 없음"),
            @ApiResponse(responseCode = "410", description = "만료된 인증 코드")
    })
    public ResponseEntity<String> resetPassword(@Valid @RequestBody PasswordResetRequestDto resetRequestDto) {
        log.info("비밀번호 초기화 요청: loginId={}, name={}", resetRequestDto.getLoginId(), resetRequestDto.getName());
        userService.resetPassword(resetRequestDto);
        return ResponseEntity.ok("비밀번호가 성공적으로 초기화되었습니다.");
    }
    
}