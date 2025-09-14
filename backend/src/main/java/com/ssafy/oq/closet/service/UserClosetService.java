package com.ssafy.oq.closet.service;

import com.ssafy.oq.category.entity.Category;
import com.ssafy.oq.closet.dto.UserClosetAddRequestDto;
import com.ssafy.oq.closet.dto.UserClosetDto;
import com.ssafy.oq.closet.dto.UserClosetUpdateRequestDto;
import com.ssafy.oq.closet.dto.UserClosetUpdateResponseDto;
import com.ssafy.oq.closet.entity.UserCloset;
import com.ssafy.oq.user.entity.User;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

public interface UserClosetService {
    /**
     * 옷장 카테고리 목록 조회
     *
     */
    public List<UserCloset> getUserClosetByUser(User user);

    /**
     * 카테고리별 옷장 목록 조회
     */
    public List<UserCloset> getUserClosetByCategory(User user, String category);

    /**
     * UserClosetId를 가지고 UserClosetDto 응답해주는 메소드
     */
    public UserClosetDto getUserClosetById(int userClosetId);

    /**
     * UserCloset을 추가하는 로직(ADD)
     * @param userCloset
     */
    public void AddUserCloset(UserClosetAddRequestDto userCloset);

    /**
     *UserCloset 수정하는 부분
     * @param userCloset
     * @return
     */
    public UserClosetUpdateResponseDto fixUserCloset(int userClosetId, UserClosetUpdateRequestDto userCloset);

    /**
     * UserCloset 삭제 로직
     * @param userClosetId
     */
    public void deleteUserCloset(int userClosetId);

    public Boolean toggleFavorite(int userClosetId);


}
