package com.ssafy.oq.user.entity;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Collections;

@Entity
@Table(name = "Users")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User implements UserDetails {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_Id")
    private Integer userId;
    
    @Column(name = "id", length = 50, nullable = false, unique = true)
    private String loginId;
    
    @Column(name = "password", nullable = false)
    private String password;
    
    @Column(name = "nick_name", length = 100, nullable = false)
    private String nickName;
    
    @Column(name = "name", length = 100, nullable = false)
    private String name;
    
    @Column(name = "birth")
    private LocalDate birth;
    
    @Column(name = "email", nullable = false)
    private String email;
    
    @Column(name = "phone", length = 20)
    private String phone;
    
    @Column(name = "address")
    private String address;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "gender", columnDefinition = "ENUM('MALE', 'FEMALE', 'OTHER')")
    private Gender gender;
    
    @Enumerated(EnumType.STRING)
    @Column(name = "role", columnDefinition = "ENUM('user', 'admin') DEFAULT 'user'")
    @Builder.Default
    private UserRole role = UserRole.user;
    
    @Column(name = "model_img")
    private String modelImg;
    
    @Column(name = "email_verified")
    @Builder.Default
    private Boolean emailVerified = false;
    
    @Column(name = "created_at", updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
    
    @Column(name = "updated_at")
    @Builder.Default
    private LocalDateTime updatedAt = LocalDateTime.now();
    
    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
    
    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return Collections.singletonList(new SimpleGrantedAuthority("ROLE_" + role.name().toUpperCase()));
    }
    
    @Override
    public String getUsername() {
        return loginId;
    }
    
    @Override
    public boolean isAccountNonExpired() {
        return true;
    }
    
    @Override
    public boolean isAccountNonLocked() {
        return true;
    }
    
    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }
    
    @Override
    public boolean isEnabled() {
        return true; // 개발 단계에서는 이메일 인증 없이도 로그인 허용
    }
    
    public enum UserRole {
        user, admin
    }
    
    public enum Gender {
        MALE, FEMALE, OTHER
    }
}