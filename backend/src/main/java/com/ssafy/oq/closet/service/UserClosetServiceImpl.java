package com.ssafy.oq.closet.service;

import com.ssafy.oq.category.entity.Category;
import com.ssafy.oq.category.repository.CategoryRepository;
import com.ssafy.oq.closet.dto.UserClosetAddRequestDto;
import com.ssafy.oq.closet.dto.UserClosetDto;
import com.ssafy.oq.closet.dto.UserClosetUpdateRequestDto;
import com.ssafy.oq.closet.dto.UserClosetUpdateResponseDto;
import com.ssafy.oq.closet.entity.UserCloset;
import com.ssafy.oq.closet.repository.UserClosetRepository;
import com.ssafy.oq.user.entity.User;
import java.util.ArrayList;
import java.util.List;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserClosetServiceImpl implements UserClosetService{

    private final UserClosetRepository userClosetRepository;
    private final CategoryRepository categoryRepository;


    /**
     * User 정보를 가지고 user정보에 맞는 userCloset가져오기!
     * @param user
     * @return
     */
    @Override
    public List<UserCloset> getUserClosetByUser(User user) {
        return userClosetRepository.findAllByUser(user);
    }

    /**
     * User 정보와 category를 가지고 UserCloset 리스트 목록 조회
     * @param user
     * @param category
     * @return
     */
    @Override
    public List<UserCloset> getUserClosetByCategory(User user, String category) {
        List<UserCloset> userClosetList = userClosetRepository.findAllByUser(user);

        List<UserCloset> resultList = new ArrayList<>();

        for(UserCloset userCloset : userClosetList){
            // categories list중에서 category가 들어가 있는지 확인하기 위한 로직!
            List<String> categories = userCloset.getClosetCategory().stream().map(Category::getCategoryName).toList();

            if(categories.contains(category)){
                resultList.add(userCloset);
            }
        }
        return resultList;
    }

    @Override
    public UserClosetDto getUserClosetById(int userClosetId) {
       return UserClosetDto.toEntity(userClosetRepository.getReferenceById(userClosetId));
    }

    /**
     * UserCloset에 옷 추가하는 로직
     * @param userCloset
     */
    @Override
    public void AddUserCloset(UserClosetAddRequestDto userCloset) {
        UserCloset closet = userCloset.toEntity();

        // Category 엔티티가 detached 상태인 경우 데이터베이스에서 다시 로드
        if (closet.getClosetCategory() != null && !closet.getClosetCategory().isEmpty()) {
            List<Category> managedCategories = closet.getClosetCategory().stream()
                    .map(category -> categoryRepository.getReferenceById(category.getCategory_id()))
                    .collect(java.util.stream.Collectors.toList());
            closet = UserCloset.builder()
                    .user(closet.getUser())
                    .closetCategory(managedCategories)
                    .itemName(closet.getItemName())
                    .brand(closet.getBrand())
                    .color(closet.getColor())
                    .size(closet.getSize())
                    .material(closet.getMaterial())
                    .purchaseDate(closet.getPurchaseDate())
                    .itemImageUrl(closet.getItemImageUrl())
                    .notes(closet.getNotes())
                    .isFavorite(closet.getIsFavorite())
                    .createdAt(closet.getCreatedAt())
                    .updatedAt(closet.getUpdatedAt())
                    .build();
        }

        userClosetRepository.save(closet);
    }

    /**
     * UserCloset 옷 수정하는 로직
     * @param userCloset
     * @return
     */
    @Transactional
    @Override
    public UserClosetUpdateResponseDto fixUserCloset(int userClosetId , UserClosetUpdateRequestDto userCloset) {
        UserCloset closet = userClosetRepository.getReferenceById(userClosetId);
        closet.updateFrom(userCloset);
        return UserClosetUpdateResponseDto.fromEntity(closet);
    }

    /**
     * UserCloset 옷 삭제하는 로직
     * @param userClosetId
     */
    @Override
    public void deleteUserCloset(int userClosetId) {
        userClosetRepository.deleteById(userClosetId);
    }

    @Override
    public Boolean toggleFavorite(int userClosetId) {
       UserCloset userCloset =  userClosetRepository.getReferenceById(userClosetId);
       userCloset.toggleFavorite();
       return userCloset.getIsFavorite();
    }


}
