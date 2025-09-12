package com.ssafy.oq.closet.service;

import com.ssafy.oq.category.entity.Category;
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
}
