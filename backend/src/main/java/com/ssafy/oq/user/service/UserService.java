package com.ssafy.oq.user.service;

import com.ssafy.oq.common.jwt.JwtTokenProvider;
import com.ssafy.oq.user.dto.*;
import com.ssafy.oq.user.entity.User;
import com.ssafy.oq.user.exception.DuplicateUserException;
import com.ssafy.oq.user.exception.EmailVerificationException;
import com.ssafy.oq.user.exception.InvalidPasswordException;
import com.ssafy.oq.user.exception.UserNotFoundException;
import com.ssafy.oq.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class UserService {
    
    private final UserRepository userRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuthenticationManager authenticationManager;
    
    /**
     * 사용자 회원가입
     * 이메일 인증 코드를 발송하고 사용자 정보를 저장합니다.
     */
    public UserResponseDto signUpUser(SignUpRequestDto signUpRequestDto) {
        log.info("사용자 회원가입 시도: loginId = {}", signUpRequestDto.getLoginId());
        
        // 비밀번호 확인 검증
        if (!signUpRequestDto.getPassword().equals(signUpRequestDto.getPasswordConfirm())) {
            throw new InvalidPasswordException("비밀번호와 비밀번호 확인이 일치하지 않습니다.");
        }
        
        // 중복 검증
        validateDuplicateUser(signUpRequestDto);
        
        // 사용자 엔티티 생성
        User user = User.builder()
                .loginId(signUpRequestDto.getLoginId())
                .password(passwordEncoder.encode(signUpRequestDto.getPassword()))
                .nickName(signUpRequestDto.getNickName())
                .name(signUpRequestDto.getName())
                .birth(signUpRequestDto.getBirth())
                .email(signUpRequestDto.getEmail())
                .phone(signUpRequestDto.getPhone())
                .address(signUpRequestDto.getAddress())
                .gender(signUpRequestDto.getGender())
                .modelImg(signUpRequestDto.getModelImg())
                .emailVerified(false)
                .build();
        
        // 사용자 저장
        User savedUser = userRepository.save(user);
        log.info("사용자 회원가입 완료: userId = {}", savedUser.getUserId());
        
        // 이메일 인증 코드 발송
        emailService.sendVerificationEmailByEmail(signUpRequestDto.getEmail());
        
        return convertToUserResponseDto(savedUser);
    }
    
    /**
     * 사용자 로그인
     * 인증 후 JWT 토큰을 생성하여 반환합니다.
     */
    public LoginResponseDto loginUser(LoginRequestDto loginRequestDto) {
        log.info("사용자 로그인 시도: loginId = {}", loginRequestDto.getLoginId());
        
        // Spring Security 인증
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequestDto.getLoginId(),
                        loginRequestDto.getPassword()
                )
        );
        
        SecurityContextHolder.getContext().setAuthentication(authentication);
        
        // 사용자 정보 조회
        User user = findUserByLoginId(loginRequestDto.getLoginId());
        
        // JWT 토큰 생성
        String accessToken = jwtTokenProvider.generateAccessToken(authentication);
        String refreshToken = jwtTokenProvider.generateRefreshToken(user.getLoginId());
        
        log.info("사용자 로그인 완료: userId = {}", user.getUserId());
        
        return LoginResponseDto.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .tokenType("Bearer")
                .accessTokenExpiresIn(jwtTokenProvider.getAccessTokenExpiration())
                .refreshTokenExpiresIn(jwtTokenProvider.getRefreshTokenExpiration())
                .user(convertToUserResponseDto(user))
                .build();
    }
    
    /**
     * 사용자 정보 조회
     */
    @Transactional(readOnly = true)
    public UserResponseDto getUserByLoginId(String loginId) {
        log.info("사용자 정보 조회: loginId = {}", loginId);
        User user = findUserByLoginId(loginId);
        return convertToUserResponseDto(user);
    }
    
    /**
     * 사용자 정보 조회 (ID)
     */
    @Transactional(readOnly = true)
    public UserResponseDto getUserByUserId(Integer userId) {
        log.info("사용자 정보 조회: userId = {}", userId);
        User user = findUserByUserId(userId);
        return convertToUserResponseDto(user);
    }
    
    /**
     * 사용자 정보 수정
     */
    public UserResponseDto updateUser(String loginId, UpdateUserRequestDto updateRequestDto) {
        log.info("사용자 정보 수정: loginId = {}", loginId);
        
        User user = findUserByLoginId(loginId);
        
        // 닉네임 중복 검사 (자신 제외)
        if (updateRequestDto.getNickName() != null && 
            !updateRequestDto.getNickName().equals(user.getNickName()) &&
            userRepository.existsByNickName(updateRequestDto.getNickName())) {
            throw new DuplicateUserException("이미 사용중인 닉네임입니다.");
        }
        
        // 정보 업데이트
        if (updateRequestDto.getNickName() != null) {
            user.setNickName(updateRequestDto.getNickName());
        }
        if (updateRequestDto.getName() != null) {
            user.setName(updateRequestDto.getName());
        }
        if (updateRequestDto.getBirth() != null) {
            user.setBirth(updateRequestDto.getBirth());
        }
        if (updateRequestDto.getPhone() != null) {
            user.setPhone(updateRequestDto.getPhone());
        }
        if (updateRequestDto.getAddress() != null) {
            user.setAddress(updateRequestDto.getAddress());
        }
        if (updateRequestDto.getGender() != null) {
            user.setGender(updateRequestDto.getGender());
        }
        if (updateRequestDto.getModelImg() != null) {
            user.setModelImg(updateRequestDto.getModelImg());
        }
        
        User updatedUser = userRepository.save(user);
        log.info("사용자 정보 수정 완료: userId = {}", updatedUser.getUserId());
        
        return convertToUserResponseDto(updatedUser);
    }
    
    /**
     * 사용자 계정 삭제
     */
    public void deleteUser(String loginId) {
        log.info("사용자 계정 삭제: loginId = {}", loginId);
        
        User user = findUserByLoginId(loginId);
        userRepository.delete(user);
        
        log.info("사용자 계정 삭제 완료: userId = {}", user.getUserId());
    }
    
    /**
     * 비밀번호 검증
     */
    @Transactional(readOnly = true)
    public boolean validatePassword(String loginId, String rawPassword) {
        log.info("비밀번호 검증: loginId = {}", loginId);
        
        User user = findUserByLoginId(loginId);
        return passwordEncoder.matches(rawPassword, user.getPassword());
    }
    
    /**
     * 비밀번호 변경
     */
    public void changePassword(String loginId, String currentPassword, String newPassword) {
        log.info("비밀번호 변경: loginId = {}", loginId);
        
        User user = findUserByLoginId(loginId);
        
        // 현재 비밀번호 검증
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new InvalidPasswordException("현재 비밀번호가 일치하지 않습니다.");
        }
        
        // 새 비밀번호 암호화 및 저장
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        
        log.info("비밀번호 변경 완료: userId = {}", user.getUserId());
    }
    
    /**
     * 이메일 인증 완료 처리
     */
    public void verifyUserEmail(String email) {
        log.info("이메일 인증 완료 처리: email = {}", email);
        
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UserNotFoundException("해당 이메일로 가입된 사용자를 찾을 수 없습니다."));
        
        user.setEmailVerified(true);
        userRepository.save(user);
        
        log.info("이메일 인증 완료: userId = {}", user.getUserId());
    }
    
    /**
     * 사용자 모델 이미지 업데이트
     */
    public void updateModelImage(Integer userId, String imageUrl) {
        log.info("사용자 모델 이미지 업데이트: userId = {}, imageUrl = {}", userId, imageUrl);
        
        User user = findUserByUserId(userId);
        user.setModelImg(imageUrl);
        userRepository.save(user);
        
        log.info("사용자 모델 이미지 업데이트 완료: userId = {}", userId);
    }
    
    /**
     * 중복 사용자 검증
     */
    private void validateDuplicateUser(SignUpRequestDto signUpRequestDto) {
        if (userRepository.existsByLoginId(signUpRequestDto.getLoginId())) {
            throw new DuplicateUserException("이미 사용중인 로그인 ID입니다.");
        }

        if (userRepository.existsByEmail(signUpRequestDto.getEmail())) {
            throw new DuplicateUserException("이미 사용중인 이메일입니다.");
        }

        if (userRepository.existsByNickName(signUpRequestDto.getNickName())) {
            throw new DuplicateUserException("이미 사용중인 닉네임입니다.");
        }
    }

    /**
     * 닉네임 중복 검증
     */
    public void validateNicknameDuplicate(String nickname) {
        if (userRepository.existsByNickName(nickname)) {
            throw new DuplicateUserException("이미 사용중인 닉네임입니다.");
        }
    }

    /**
     * 로그인 ID 중복 검증
     */
    public void validateLoginIdDuplicate(String loginId) {
        if (userRepository.existsByLoginId(loginId)) {
            throw new DuplicateUserException("이미 사용중인 아이디입니다.");
        }
    }

    /**
     * 이메일 중복 검증
     */
    public void validateEmailDuplicate(String email) {
        if (userRepository.existsByEmail(email)) {
            throw new DuplicateUserException("이미 사용중인 이메일입니다.");
        }
    }
    
    /**
     * 로그인 ID로 사용자 조회
     */
    private User findUserByLoginId(String loginId) {
        return userRepository.findByLoginId(loginId)
                .orElseThrow(() -> new UserNotFoundException("사용자를 찾을 수 없습니다."));
    }
    
    /**
     * 사용자 ID로 사용자 조회
     */
    private User findUserByUserId(Integer userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("사용자를 찾을 수 없습니다."));
    }
    
    /**
     * 아이디 찾기
     * 이름과 이메일 인증을 통해 아이디를 찾습니다.
     */
    @Transactional(readOnly = true)
    public FindIdResponseDto findLoginId(FindIdRequestDto findIdRequestDto) {
        log.info("아이디 찾기 시도: name = {}, email = {}", findIdRequestDto.getName(), findIdRequestDto.getEmail());

        // 인증된 코드의 이메일 주소 조회 (재사용용)
        String verifiedEmail = emailService.getEmailByVerifiedCode(findIdRequestDto.getVerificationCode());

        // 인증된 이메일과 요청 이메일 일치 확인
        if (!verifiedEmail.equals(findIdRequestDto.getEmail())) {
            throw new EmailVerificationException("인증 코드와 이메일이 일치하지 않습니다.");
        }

        // 이름과 이메일로 사용자 조회
        User user = userRepository.findByNameAndEmail(findIdRequestDto.getName(), findIdRequestDto.getEmail())
                .orElseThrow(() -> new UserNotFoundException("해당 정보로 가입된 사용자를 찾을 수 없습니다."));

        log.info("아이디 찾기 완료: loginId = {}", user.getLoginId());

        return FindIdResponseDto.of(user.getLoginId(), user.getCreatedAt());
    }
    
    /**
     * 비밀번호 초기화
     * 아이디, 이름, 이메일 인증을 통해 비밀번호를 재설정합니다.
     */
    public void resetPassword(PasswordResetRequestDto resetRequestDto) {
        log.info("비밀번호 초기화 시도: loginId = {}, name = {}", resetRequestDto.getLoginId(), resetRequestDto.getName());

        // 비밀번호와 비밀번호 확인 일치 검증
        if (!resetRequestDto.getNewPassword().equals(resetRequestDto.getConfirmPassword())) {
            throw new InvalidPasswordException("새 비밀번호와 비밀번호 확인이 일치하지 않습니다.");
        }

        // 인증된 코드의 이메일 주소 조회 (재사용용)
        String verifiedEmail = emailService.getEmailByVerifiedCode(resetRequestDto.getVerificationCode());

        // 인증된 이메일과 요청 이메일 일치 확인
        if (!verifiedEmail.equals(resetRequestDto.getEmail())) {
            throw new EmailVerificationException("인증 코드와 이메일이 일치하지 않습니다.");
        }

        // 아이디, 이름, 이메일로 사용자 조회
        User user = userRepository.findByLoginIdAndNameAndEmail(
                resetRequestDto.getLoginId(),
                resetRequestDto.getName(),
                resetRequestDto.getEmail())
                .orElseThrow(() -> new UserNotFoundException("해당 정보로 가입된 사용자를 찾을 수 없습니다."));

        // 비밀번호 재설정
        user.setPassword(passwordEncoder.encode(resetRequestDto.getNewPassword()));
        userRepository.save(user);

        log.info("비밀번호 초기화 완료: userId = {}", user.getUserId());
    }
    
    /**
     * User 엔티티를 UserResponseDto로 변환
     */
    private UserResponseDto convertToUserResponseDto(User user) {
        return UserResponseDto.builder()
                .userId(user.getUserId())
                .loginId(user.getLoginId())
                .nickName(user.getNickName())
                .name(user.getName())
                .birth(user.getBirth())
                .email(user.getEmail())
                .phone(user.getPhone())
                .address(user.getAddress())
                .role(user.getRole() != null ? user.getRole().name() : null)
                .modelImg(user.getModelImg())
                .emailVerified(user.getEmailVerified())
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }
}