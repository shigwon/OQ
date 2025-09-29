package com.ssafy.oq.user.repository;

import com.ssafy.oq.user.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Integer> {
    
    Optional<User> findByLoginId(String loginId);
    
    Optional<User> findByEmail(String email);
    
    boolean existsByLoginId(String loginId);
    
    boolean existsByEmail(String email);
    
    boolean existsByNickName(String nickName);
    
    Optional<User> findByNameAndEmail(String name, String email);
    
    Optional<User> findByLoginIdAndNameAndEmail(String loginId, String name, String email);
}