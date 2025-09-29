package com.ssafy.oq.community.repository;

import com.ssafy.oq.community.entity.PostLike;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PostLikeRepository extends JpaRepository<PostLike, Long> {

    @Query("SELECT pl FROM PostLike pl WHERE pl.user.userId = :userId AND pl.post.postId = :postId")
    Optional<PostLike> findByUserIdAndPostId(@Param("userId") Integer userId, @Param("postId") Long postId);

    @Query("SELECT COUNT(pl) FROM PostLike pl WHERE pl.post.postId = :postId AND pl.likeType = 'LIKE'")
    Long countLikesByPostId(@Param("postId") Long postId);

    @Query("SELECT COUNT(pl) FROM PostLike pl WHERE pl.post.postId = :postId AND pl.likeType = 'DISLIKE'")
    Long countDislikesByPostId(@Param("postId") Long postId);
}