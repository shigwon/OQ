package com.ssafy.oq.community.service;

import com.ssafy.oq.community.dto.CommentRequestDto;
import com.ssafy.oq.community.dto.CommentResponseDto;
import com.ssafy.oq.community.dto.LikeRequestDto;
import com.ssafy.oq.community.entity.Comment;
import com.ssafy.oq.community.entity.CommentLike;
import com.ssafy.oq.community.entity.CommunityPost;
import com.ssafy.oq.community.entity.PostLike;
import com.ssafy.oq.community.repository.CommentLikeRepository;
import com.ssafy.oq.community.repository.CommentRepository;
import com.ssafy.oq.community.repository.CommunityPostRepository;
import com.ssafy.oq.user.entity.User;
import com.ssafy.oq.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CommentService {

    private final CommentRepository commentRepository;
    private final CommentLikeRepository commentLikeRepository;
    private final CommunityPostRepository communityPostRepository;
    private final UserRepository userRepository;

    @Transactional
    public CommentResponseDto createComment(Long postId, CommentRequestDto requestDto, Integer userId) {
        CommunityPost post = communityPostRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("게시글을 찾을 수 없습니다."));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        Comment parentComment = null;
        if (requestDto.getParentCommentId() != null) {
            parentComment = commentRepository.findById(requestDto.getParentCommentId())
                    .orElseThrow(() -> new RuntimeException("부모 댓글을 찾을 수 없습니다."));
        }

        Comment comment = Comment.builder()
                .content(requestDto.getContent())
                .imageUrl(requestDto.getImageUrl())
                .user(user)
                .post(post)
                .parentComment(parentComment)
                .build();

        Comment savedComment = commentRepository.save(comment);
        
        // 게시글의 댓글 수 증가
        post.incrementCommentCount();
        communityPostRepository.save(post);

        return CommentResponseDto.from(savedComment);
    }

    public List<CommentResponseDto> getCommentsByPostId(Long postId, Integer currentUserId) {
        List<Comment> topLevelComments = commentRepository.findTopLevelCommentsByPostId(postId);
        
        return topLevelComments.stream()
                .map(comment -> {
                    CommentResponseDto dto = CommentResponseDto.from(comment);
                    if (currentUserId != null) {
                        setCommentLikeStatus(dto, comment.getCommentId(), currentUserId);
                        // 대댓글에도 좋아요 상태 설정
                        setRepliesLikeStatus(dto.getReplies(), currentUserId);
                    }
                    return dto;
                })
                .collect(Collectors.toList());
    }

    public Page<CommentResponseDto> getCommentsByPostId(Long postId, int page, int size, Integer currentUserId) {
        Pageable pageable = PageRequest.of(page, size);
        Page<Comment> comments = commentRepository.findByPostIdWithUser(postId, pageable);
        
        return comments.map(comment -> {
            CommentResponseDto dto = CommentResponseDto.from(comment);
            if (currentUserId != null) {
                setCommentLikeStatus(dto, comment.getCommentId(), currentUserId);
            }
            return dto;
        });
    }

    @Transactional
    public CommentResponseDto updateComment(Long commentId, CommentRequestDto requestDto, Integer userId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("댓글을 찾을 수 없습니다."));

        if (!comment.getUser().getUserId().equals(userId)) {
            throw new RuntimeException("댓글 수정 권한이 없습니다.");
        }

        comment.setContent(requestDto.getContent());
        comment.setImageUrl(requestDto.getImageUrl());

        Comment updatedComment = commentRepository.save(comment);
        return CommentResponseDto.from(updatedComment);
    }

    @Transactional
    public void deleteComment(Long commentId, Integer userId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("댓글을 찾을 수 없습니다."));

        if (!comment.getUser().getUserId().equals(userId)) {
            throw new RuntimeException("댓글 삭제 권한이 없습니다.");
        }

        CommunityPost post = comment.getPost();
        
        commentRepository.delete(comment);
        
        // 게시글의 댓글 수 감소
        post.decrementCommentCount();
        communityPostRepository.save(post);
    }

    @Transactional
    public void toggleCommentLike(Long commentId, LikeRequestDto requestDto, Integer userId) {
        Comment comment = commentRepository.findById(commentId)
                .orElseThrow(() -> new RuntimeException("댓글을 찾을 수 없습니다."));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        Optional<CommentLike> existingLike = commentLikeRepository.findByUserIdAndCommentId(userId, commentId);

        if (existingLike.isPresent()) {
            CommentLike commentLike = existingLike.get();
            if (commentLike.getLikeType() == requestDto.getLikeType()) {
                // 같은 타입이면 취소
                commentLikeRepository.delete(commentLike);
                updateCommentLikeCounts(comment, commentId);
            } else {
                // 다른 타입이면 변경
                commentLike.setLikeType(requestDto.getLikeType());
                commentLikeRepository.save(commentLike);
                updateCommentLikeCounts(comment, commentId);
            }
        } else {
            // 새로운 좋아요/싫어요
            CommentLike newLike = CommentLike.builder()
                    .likeType(requestDto.getLikeType())
                    .user(user)
                    .comment(comment)
                    .build();
            commentLikeRepository.save(newLike);
            updateCommentLikeCounts(comment, commentId);
        }
    }

    private void updateCommentLikeCounts(Comment comment, Long commentId) {
        Long likeCount = commentLikeRepository.countLikesByCommentId(commentId);
        Long dislikeCount = commentLikeRepository.countDislikesByCommentId(commentId);
        
        comment.setLikeCount(likeCount.intValue());
        comment.setDislikeCount(dislikeCount.intValue());
        commentRepository.save(comment);
    }

    private void setCommentLikeStatus(CommentResponseDto dto, Long commentId, Integer userId) {
        Optional<CommentLike> userLike = commentLikeRepository.findByUserIdAndCommentId(userId, commentId);
        if (userLike.isPresent()) {
            dto.setIsLiked(userLike.get().getLikeType() == PostLike.LikeType.LIKE);
            dto.setIsDisliked(userLike.get().getLikeType() == PostLike.LikeType.DISLIKE);
        } else {
            dto.setIsLiked(false);
            dto.setIsDisliked(false);
        }
    }

    private void setRepliesLikeStatus(List<CommentResponseDto> replies, Integer userId) {
        for (CommentResponseDto reply : replies) {
            setCommentLikeStatus(reply, reply.getCommentId(), userId);
        }
    }
}