package com.ssafy.oq.closet.repository;

import com.ssafy.oq.closet.entity.UserCloset;
import com.ssafy.oq.user.entity.User;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserClosetRepository extends JpaRepository<UserCloset, Integer> {

    List<UserCloset> findAllByUser(User user);
}
