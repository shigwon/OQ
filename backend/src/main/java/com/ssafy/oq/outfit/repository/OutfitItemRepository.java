package com.ssafy.oq.outfit.repository;

import com.ssafy.oq.outfit.entity.OutfitItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface OutfitItemRepository extends JpaRepository<OutfitItem, Integer> {

    List<OutfitItem> findByOutfitRecommendationOutfitIdOrderByDisplayOrder(Integer outfitId);

    List<OutfitItem> findByUserClosetUserClosetIdOrderByDisplayOrder(Integer closetId);

    @Query("SELECT o FROM OutfitItem o WHERE o.outfitRecommendation.outfitId = :outfitId AND o.itemType = :itemType ORDER BY o.displayOrder")
    List<OutfitItem> findByOutfitIdAndItemType(@Param("outfitId") Integer outfitId, @Param("itemType") String itemType);

    @Query("SELECT o FROM OutfitItem o WHERE o.outfitRecommendation.user.userId = :userId ORDER BY o.outfitRecommendation.createdAt DESC, o.displayOrder")
    List<OutfitItem> findByUserId(@Param("userId") Integer userId);

    Optional<OutfitItem> findByOutfitItemIdAndOutfitRecommendationUserUserId(Integer outfitItemId, Integer userId);

    boolean existsByOutfitItemIdAndOutfitRecommendationUserUserId(Integer outfitItemId, Integer userId);

    void deleteByOutfitItemIdAndOutfitRecommendationUserUserId(Integer outfitItemId, Integer userId);

    void deleteByOutfitRecommendationOutfitId(Integer outfitId);

    @Query("SELECT MAX(o.displayOrder) FROM OutfitItem o WHERE o.outfitRecommendation.outfitId = :outfitId")
    Integer findMaxDisplayOrderByOutfitId(@Param("outfitId") Integer outfitId);
}