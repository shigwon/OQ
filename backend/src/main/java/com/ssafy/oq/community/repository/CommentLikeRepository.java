package com.ssafy.oq.community.repository;

import com.ssafy.oq.community.entity.CommentLike;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CommentLikeRepository extends JpaRepository<CommentLike, Long> {

    @Query("SELECT cl FROM CommentLike cl WHERE cl.user.userId = :userId AND cl.comment.commentId = :commentId")
    Optional<CommentLike> findByUserIdAndCommentId(@Param("userId") Integer userId, @Param("commentId") Long commentId);

    @Query("SELECT COUNT(cl) FROM CommentLike cl WHERE cl.comment.commentId = :commentId AND cl.likeType = 'LIKE'")
    Long countLikesByCommentId(@Param("commentId") Long commentId);

    @Query("SELECT COUNT(cl) FROM CommentLike cl WHERE cl.comment.commentId = :commentId AND cl.likeType = 'DISLIKE'")
    Long countDislikesByCommentId(@Param("commentId") Long commentId);
}