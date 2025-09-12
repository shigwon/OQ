package com.ssafy.oq.closet.service;

import com.ssafy.oq.closet.entity.UserCloset;
import com.ssafy.oq.closet.repository.UserClosetRepository;
import com.ssafy.oq.user.entity.User;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserClosetServiceImpl implements UserClosetService{

    private final UserClosetRepository userClosetRepository;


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
            if(userCloset.getClosetCategory().getCategoryName().equals("category")){
                resultList.add(userCloset);
            }
        }
        return resultList;
    }
}
