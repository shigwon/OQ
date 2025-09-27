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
            // 카테고리 이름이 매개변수와 일치하는지 확인
            String userCategory = userCloset.getCategoryName();

            if(userCategory != null && userCategory.equals(category)){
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

        // 카테고리는 무시하고 단순하게 저장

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
