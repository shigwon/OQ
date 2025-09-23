package com.ssafy.oq.community.repository;

import com.ssafy.oq.community.entity.CommunityPost;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface CommunityPostRepository extends JpaRepository<CommunityPost, Long> {

    @Query("SELECT p FROM CommunityPost p JOIN FETCH p.user ORDER BY p.createdAt DESC")
    Page<CommunityPost> findAllWithUser(Pageable pageable);

    @Query("SELECT p FROM CommunityPost p JOIN FETCH p.user WHERE p.user.userId = :userId ORDER BY p.createdAt DESC")
    Page<CommunityPost> findByUserIdWithUser(@Param("userId") Integer userId, Pageable pageable);

    @Query("SELECT p FROM CommunityPost p JOIN FETCH p.user WHERE " +
           "p.title LIKE %:keyword% OR p.content LIKE %:keyword% " +
           "ORDER BY p.createdAt DESC")
    Page<CommunityPost> findByKeywordWithUser(@Param("keyword") String keyword, Pageable pageable);

    @Query("SELECT p FROM CommunityPost p JOIN FETCH p.user WHERE p.postId = :postId")
    CommunityPost findByIdWithUser(@Param("postId") Long postId);
}