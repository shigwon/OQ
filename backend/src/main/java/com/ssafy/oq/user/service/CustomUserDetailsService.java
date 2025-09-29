package com.ssafy.oq.user.service;

import com.ssafy.oq.user.entity.User;
import com.ssafy.oq.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CustomUserDetailsService implements UserDetailsService {
    
    private final UserRepository userRepository;
    
    /**
     * Spring Security에서 사용자 인증을 위해 호출하는 메서드
     * 로그인 ID로 사용자를 조회하고 UserDetails 객체를 반환합니다.
     * 
     * @param username 사용자의 로그인 ID
     * @return UserDetails 인터페이스를 구현한 User 엔티티
     * @throws UsernameNotFoundException 사용자를 찾을 수 없는 경우
     */
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        log.debug("사용자 인증 정보 로딩: username = {}", username);
        
        User user = userRepository.findByLoginId(username)
                .orElseThrow(() -> {
                    log.warn("사용자를 찾을 수 없음: username = {}", username);
                    return new UsernameNotFoundException("사용자를 찾을 수 없습니다: " + username);
                });
        
        log.debug("사용자 인증 정보 로딩 완료: userId = {}, username = {}, emailVerified = {}", 
                 user.getUserId(), user.getLoginId(), user.getEmailVerified());
        
        return user;
    }
    
    /**
     * 사용자 ID로 UserDetails 조회 (선택적 메서드)
     * JWT 토큰 검증 등에서 사용할 수 있습니다.
     * 
     * @param userId 사용자 ID
     * @return UserDetails 인터페이스를 구현한 User 엔티티
     * @throws UsernameNotFoundException 사용자를 찾을 수 없는 경우
     */
    public UserDetails loadUserByUserId(Integer userId) throws UsernameNotFoundException {
        log.debug("사용자 인증 정보 로딩 (ID): userId = {}", userId);
        
        User user = userRepository.findById(userId)
                .orElseThrow(() -> {
                    log.warn("사용자를 찾을 수 없음 (ID): userId = {}", userId);
                    return new UsernameNotFoundException("사용자를 찾을 수 없습니다: " + userId);
                });
        
        log.debug("사용자 인증 정보 로딩 완료 (ID): userId = {}, username = {}, emailVerified = {}", 
                 user.getUserId(), user.getLoginId(), user.getEmailVerified());
        
        return user;
    }
    
    /**
     * 이메일로 UserDetails 조회 (선택적 메서드)
     * 이메일 기반 로그인이나 복구 기능에서 사용할 수 있습니다.
     * 
     * @param email 사용자 이메일
     * @return UserDetails 인터페이스를 구현한 User 엔티티
     * @throws UsernameNotFoundException 사용자를 찾을 수 없는 경우
     */
    public UserDetails loadUserByEmail(String email) throws UsernameNotFoundException {
        log.debug("사용자 인증 정보 로딩 (이메일): email = {}", email);
        
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> {
                    log.warn("사용자를 찾을 수 없음 (이메일): email = {}", email);
                    return new UsernameNotFoundException("사용자를 찾을 수 없습니다: " + email);
                });
        
        log.debug("사용자 인증 정보 로딩 완료 (이메일): userId = {}, username = {}, email = {}, emailVerified = {}", 
                 user.getUserId(), user.getLoginId(), user.getEmail(), user.getEmailVerified());
        
        return user;
    }
}