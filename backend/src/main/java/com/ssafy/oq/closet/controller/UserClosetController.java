package com.ssafy.oq.closet.controller;

import com.ssafy.oq.category.entity.Category;
import com.ssafy.oq.category.repository.CategoryRepository;
import com.ssafy.oq.closet.entity.UserCloset;
import com.ssafy.oq.closet.service.UserClosetService;
import com.ssafy.oq.user.entity.User;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;

@Controller
@RequestMapping("/api/closets")
@RequiredArgsConstructor
public class UserClosetController {

    private final UserClosetService userClosetService;
    private final CategoryRepository categoryRepository;

    /**
     * 내 옷장 목록 -> 자신의 옷장에 있는 items들
     * @param user
     * @return
     */
    @GetMapping("/items")
    public ResponseEntity<List<UserCloset>> getUserClosetByUser(
            @AuthenticationPrincipal User user,
            @RequestParam(value = "categoryId", required = false) Integer categoryId){
        List<UserCloset> userClosetList;
        // categoryId 가 존재할때 -> category별로 조회하고자 할때
        if(categoryId != null){
            Category category = categoryRepository.getReferenceById(categoryId);
            userClosetList = userClosetService.getUserClosetByCategory(user,category.getCategoryName());
        }
        // categoryId가 존재하지 않을때 -> 회원이 가지고 있는 모든
        else{
            userClosetList = userClosetService.getUserClosetByUser(user);
        }
        return ResponseEntity.ok(userClosetList);
    }


}
