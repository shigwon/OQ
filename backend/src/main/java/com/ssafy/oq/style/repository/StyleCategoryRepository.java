package com.ssafy.oq.style.repository;

import com.ssafy.oq.style.entity.StyleCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface StyleCategoryRepository extends JpaRepository<StyleCategory, Integer> {
    
    List<StyleCategory> findByIsActiveTrueOrderByCategoryName();
    
    Optional<StyleCategory> findByCategoryName(String categoryName);
    
    boolean existsByCategoryName(String categoryName);
    
    @Query("SELECT sc FROM StyleCategory sc WHERE sc.isActive = true")
    List<StyleCategory> findAllActive();
}