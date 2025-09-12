package com.ssafy.oq.closet.repository;

import com.ssafy.oq.closet.entity.UserCloset;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserClosetRepository extends JpaRepository<UserCloset, Integer> {

}
