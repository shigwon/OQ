package com.ssafy.oq.style.repository;

import com.ssafy.oq.style.entity.StyleImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StyleImageRepository extends JpaRepository<StyleImage, Integer> {
    
    List<StyleImage> findByStyleCategoryStyleCategoryIdAndIsActiveTrueOrderByDisplayOrder(Integer styleCategoryId);
    
    @Query("SELECT si FROM StyleImage si WHERE si.styleCategory.categoryName = :categoryName AND si.isActive = true ORDER BY si.displayOrder")
    List<StyleImage> findByCategoryNameAndActive(@Param("categoryName") String categoryName);
    
    @Query("SELECT si FROM StyleImage si JOIN FETCH si.styleCategory WHERE si.isActive = true ORDER BY si.styleCategory.categoryName, si.displayOrder")
    List<StyleImage> findAllActiveWithCategory();
    
    boolean existsByImageUrl(String imageUrl);
}