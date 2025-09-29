package com.ssafy.oq.outfit.service;

import com.ssafy.oq.outfit.dto.OutfitItemRequestDto;
import com.ssafy.oq.outfit.dto.OutfitItemResponseDto;

import java.util.List;

public interface OutfitItemService {

    OutfitItemResponseDto createOutfitItem(Integer userId, OutfitItemRequestDto requestDto);

    OutfitItemResponseDto getOutfitItemById(Integer userId, Integer outfitItemId);

    List<OutfitItemResponseDto> getOutfitItemsByOutfitId(Integer outfitId);

    List<OutfitItemResponseDto> getOutfitItemsByClosetId(Integer closetId);

    List<OutfitItemResponseDto> getOutfitItemsByOutfitIdAndItemType(Integer outfitId, String itemType);

    List<OutfitItemResponseDto> getOutfitItemsByUserId(Integer userId);

    OutfitItemResponseDto updateOutfitItem(Integer userId, Integer outfitItemId, OutfitItemRequestDto requestDto);

    void deleteOutfitItem(Integer userId, Integer outfitItemId);

    void deleteOutfitItemsByOutfitId(Integer outfitId);

    boolean existsByUserIdAndOutfitItemId(Integer userId, Integer outfitItemId);

    Integer getNextDisplayOrder(Integer outfitId);
}