package com.ssafy.oq.style.repository;

import com.ssafy.oq.style.entity.UserStylePreference;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserStylePreferenceRepository extends JpaRepository<UserStylePreference, Integer> {
    
    List<UserStylePreference> findByUserUserIdOrderByCreatedAt(Integer userId);
    
    @Query("SELECT usp FROM UserStylePreference usp " +
           "JOIN FETCH usp.styleCategory sc " +
           "WHERE usp.user.userId = :userId " +
           "ORDER BY sc.categoryName")
    List<UserStylePreference> findByUserIdWithStyleCategory(@Param("userId") Integer userId);
    
    Optional<UserStylePreference> findByUserUserIdAndStyleCategoryStyleCategoryId(Integer userId, Integer styleCategoryId);
    
    boolean existsByUserUserIdAndStyleCategoryStyleCategoryId(Integer userId, Integer styleCategoryId);
    
    @Modifying
    @Transactional
    @Query("DELETE FROM UserStylePreference usp WHERE usp.user.userId = :userId")
    void deleteByUserId(@Param("userId") Integer userId);
    
    
    @Query("SELECT COUNT(usp) FROM UserStylePreference usp WHERE usp.user.userId = :userId")
    Long countByUserId(@Param("userId") Integer userId);
}