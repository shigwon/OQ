package com.ssafy.oq.outfit.service;

import com.ssafy.oq.closet.entity.UserCloset;
import com.ssafy.oq.closet.repository.UserClosetRepository;
import com.ssafy.oq.outfit.dto.OutfitItemRequestDto;
import com.ssafy.oq.outfit.dto.OutfitItemResponseDto;
import com.ssafy.oq.outfit.entity.OutfitItem;
import com.ssafy.oq.outfit.entity.OutfitRecommendation;
import com.ssafy.oq.outfit.repository.OutfitItemRepository;
import com.ssafy.oq.outfit.repository.OutfitRecommendationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class OutfitItemServiceImpl implements OutfitItemService {

    private final OutfitItemRepository outfitItemRepository;
    private final OutfitRecommendationRepository outfitRecommendationRepository;
    private final UserClosetRepository userClosetRepository;

    @Override
    @Transactional
    public OutfitItemResponseDto createOutfitItem(Integer userId, OutfitItemRequestDto requestDto) {
        OutfitRecommendation outfitRecommendation = outfitRecommendationRepository.findByOutfitIdAndUserUserId(requestDto.getOutfitId(), userId)
                .orElseThrow(() -> new RuntimeException("코디 추천을 찾을 수 없습니다: " + requestDto.getOutfitId()));

        UserCloset userCloset = null;
        if (requestDto.getClosetId() != null) {
            userCloset = userClosetRepository.findById(requestDto.getClosetId())
                    .orElseThrow(() -> new RuntimeException("옷장 아이템을 찾을 수 없습니다: " + requestDto.getClosetId()));
        }

        Integer displayOrder = requestDto.getDisplayOrder() != null ?
                requestDto.getDisplayOrder() : getNextDisplayOrder(requestDto.getOutfitId());

        OutfitItem outfitItem = OutfitItem.builder()
                .outfitRecommendation(outfitRecommendation)
                .userCloset(userCloset)
                .itemType(requestDto.getItemType())
                .externalItemUrl(requestDto.getExternalItemUrl())
                .externalItemName(requestDto.getExternalItemName())
                .displayOrder(displayOrder)
                .build();

        OutfitItem savedItem = outfitItemRepository.save(outfitItem);
        return convertToResponseDto(savedItem);
    }

    @Override
    public OutfitItemResponseDto getOutfitItemById(Integer userId, Integer outfitItemId) {
        OutfitItem outfitItem = outfitItemRepository.findByOutfitItemIdAndOutfitRecommendationUserUserId(outfitItemId, userId)
                .orElseThrow(() -> new RuntimeException("코디 아이템을 찾을 수 없습니다: " + outfitItemId));

        return convertToResponseDto(outfitItem);
    }

    @Override
    public List<OutfitItemResponseDto> getOutfitItemsByOutfitId(Integer outfitId) {
        List<OutfitItem> outfitItems = outfitItemRepository.findByOutfitRecommendationOutfitIdOrderByDisplayOrder(outfitId);
        return outfitItems.stream()
                .map(this::convertToResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<OutfitItemResponseDto> getOutfitItemsByClosetId(Integer closetId) {
        List<OutfitItem> outfitItems = outfitItemRepository.findByUserClosetUserClosetIdOrderByDisplayOrder(closetId);
        return outfitItems.stream()
                .map(this::convertToResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<OutfitItemResponseDto> getOutfitItemsByOutfitIdAndItemType(Integer outfitId, String itemType) {
        List<OutfitItem> outfitItems = outfitItemRepository.findByOutfitIdAndItemType(outfitId, itemType);
        return outfitItems.stream()
                .map(this::convertToResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<OutfitItemResponseDto> getOutfitItemsByUserId(Integer userId) {
        List<OutfitItem> outfitItems = outfitItemRepository.findByUserId(userId);
        return outfitItems.stream()
                .map(this::convertToResponseDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public OutfitItemResponseDto updateOutfitItem(Integer userId, Integer outfitItemId, OutfitItemRequestDto requestDto) {
        OutfitItem outfitItem = outfitItemRepository.findByOutfitItemIdAndOutfitRecommendationUserUserId(outfitItemId, userId)
                .orElseThrow(() -> new RuntimeException("코디 아이템을 찾을 수 없습니다: " + outfitItemId));

        if (requestDto.getClosetId() != null) {
            UserCloset userCloset = userClosetRepository.findById(requestDto.getClosetId())
                    .orElseThrow(() -> new RuntimeException("옷장 아이템을 찾을 수 없습니다: " + requestDto.getClosetId()));
            outfitItem.setUserCloset(userCloset);
        }

        if (requestDto.getItemType() != null) {
            outfitItem.setItemType(requestDto.getItemType());
        }
        if (requestDto.getExternalItemUrl() != null) {
            outfitItem.setExternalItemUrl(requestDto.getExternalItemUrl());
        }
        if (requestDto.getExternalItemName() != null) {
            outfitItem.setExternalItemName(requestDto.getExternalItemName());
        }
        if (requestDto.getDisplayOrder() != null) {
            outfitItem.setDisplayOrder(requestDto.getDisplayOrder());
        }

        OutfitItem updatedItem = outfitItemRepository.save(outfitItem);
        return convertToResponseDto(updatedItem);
    }

    @Override
    @Transactional
    public void deleteOutfitItem(Integer userId, Integer outfitItemId) {
        if (!outfitItemRepository.existsByOutfitItemIdAndOutfitRecommendationUserUserId(outfitItemId, userId)) {
            throw new RuntimeException("코디 아이템을 찾을 수 없습니다: " + outfitItemId);
        }
        outfitItemRepository.deleteByOutfitItemIdAndOutfitRecommendationUserUserId(outfitItemId, userId);
    }

    @Override
    @Transactional
    public void deleteOutfitItemsByOutfitId(Integer outfitId) {
        outfitItemRepository.deleteByOutfitRecommendationOutfitId(outfitId);
    }

    @Override
    public boolean existsByUserIdAndOutfitItemId(Integer userId, Integer outfitItemId) {
        return outfitItemRepository.existsByOutfitItemIdAndOutfitRecommendationUserUserId(outfitItemId, userId);
    }

    @Override
    public Integer getNextDisplayOrder(Integer outfitId) {
        Integer maxOrder = outfitItemRepository.findMaxDisplayOrderByOutfitId(outfitId);
        return maxOrder != null ? maxOrder + 1 : 0;
    }

    private OutfitItemResponseDto convertToResponseDto(OutfitItem outfitItem) {
        OutfitItemResponseDto.OutfitItemResponseDtoBuilder builder = OutfitItemResponseDto.builder()
                .outfitItemId(outfitItem.getOutfitItemId())
                .outfitId(outfitItem.getOutfitRecommendation().getOutfitId())
                .itemType(outfitItem.getItemType())
                .externalItemUrl(outfitItem.getExternalItemUrl())
                .externalItemName(outfitItem.getExternalItemName())
                .displayOrder(outfitItem.getDisplayOrder());

        if (outfitItem.getUserCloset() != null) {
            UserCloset closet = outfitItem.getUserCloset();
            builder.closetId(closet.getUserClosetId())
                   .clothingName(closet.getItemName())
                   .clothingImage(closet.getItemImageUrl())
                   .brand(closet.getBrand());

            if (closet.getCategoryName() != null) {
                // categories는 더 이상 리스트가 아니라 단일 문자열이므로 적절히 처리
                // 필요에 따라 이 부분을 수정하거나 제거
            }
        }

        return builder.build();
    }
}