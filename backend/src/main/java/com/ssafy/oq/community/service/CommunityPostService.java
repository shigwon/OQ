package com.ssafy.oq.community.service;

import com.ssafy.oq.community.dto.CommunityPostRequestDto;
import com.ssafy.oq.community.dto.CommunityPostResponseDto;
import com.ssafy.oq.community.dto.LikeRequestDto;
import com.ssafy.oq.community.entity.CommunityPost;
import com.ssafy.oq.community.entity.PostLike;
import com.ssafy.oq.community.repository.CommunityPostRepository;
import com.ssafy.oq.community.repository.PostLikeRepository;
import com.ssafy.oq.user.entity.User;
import com.ssafy.oq.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CommunityPostService {

    private final CommunityPostRepository communityPostRepository;
    private final PostLikeRepository postLikeRepository;
    private final UserRepository userRepository;

    @Transactional
    public CommunityPostResponseDto createPost(CommunityPostRequestDto requestDto, Integer userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        CommunityPost post = CommunityPost.builder()
                .title(requestDto.getTitle())
                .content(requestDto.getContent())
                .imageUrl(requestDto.getImageUrl())
                .user(user)
                .build();

        CommunityPost savedPost = communityPostRepository.save(post);
        return CommunityPostResponseDto.from(savedPost);
    }

    public Page<CommunityPostResponseDto> getAllPosts(int page, int size, Integer currentUserId) {
        Pageable pageable = PageRequest.of(page, size);
        Page<CommunityPost> posts = communityPostRepository.findAllWithUser(pageable);
        
        return posts.map(post -> {
            CommunityPostResponseDto dto = CommunityPostResponseDto.from(post);
            if (currentUserId != null) {
                setLikeStatus(dto, post.getPostId(), currentUserId);
            }
            return dto;
        });
    }

    public CommunityPostResponseDto getPostById(Long postId, Integer currentUserId) {
        CommunityPost post = communityPostRepository.findByIdWithUser(postId);
        if (post == null) {
            throw new RuntimeException("게시글을 찾을 수 없습니다.");
        }

        CommunityPostResponseDto dto = CommunityPostResponseDto.from(post);
        if (currentUserId != null) {
            setLikeStatus(dto, postId, currentUserId);
        }
        return dto;
    }

    @Transactional
    public void incrementViewCount(Long postId) {
        CommunityPost post = communityPostRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("게시글을 찾을 수 없습니다."));
        post.incrementViewCount();
        communityPostRepository.save(post);
    }

    public Page<CommunityPostResponseDto> getPostsByUserId(Integer userId, int page, int size, Integer currentUserId) {
        Pageable pageable = PageRequest.of(page, size);
        Page<CommunityPost> posts = communityPostRepository.findByUserIdWithUser(userId, pageable);
        
        return posts.map(post -> {
            CommunityPostResponseDto dto = CommunityPostResponseDto.from(post);
            if (currentUserId != null) {
                setLikeStatus(dto, post.getPostId(), currentUserId);
            }
            return dto;
        });
    }

    public Page<CommunityPostResponseDto> searchPosts(String keyword, int page, int size, Integer currentUserId) {
        Pageable pageable = PageRequest.of(page, size);
        Page<CommunityPost> posts = communityPostRepository.findByKeywordWithUser(keyword, pageable);
        
        return posts.map(post -> {
            CommunityPostResponseDto dto = CommunityPostResponseDto.from(post);
            if (currentUserId != null) {
                setLikeStatus(dto, post.getPostId(), currentUserId);
            }
            return dto;
        });
    }

    @Transactional
    public CommunityPostResponseDto updatePost(Long postId, CommunityPostRequestDto requestDto, Integer userId) {
        CommunityPost post = communityPostRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("게시글을 찾을 수 없습니다."));

        if (!post.getUser().getUserId().equals(userId)) {
            throw new RuntimeException("게시글 수정 권한이 없습니다.");
        }

        post.setTitle(requestDto.getTitle());
        post.setContent(requestDto.getContent());
        post.setImageUrl(requestDto.getImageUrl());

        CommunityPost updatedPost = communityPostRepository.save(post);
        return CommunityPostResponseDto.from(updatedPost);
    }

    @Transactional
    public void deletePost(Long postId, Integer userId) {
        CommunityPost post = communityPostRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("게시글을 찾을 수 없습니다."));

        if (!post.getUser().getUserId().equals(userId)) {
            throw new RuntimeException("게시글 삭제 권한이 없습니다.");
        }

        communityPostRepository.delete(post);
    }

    @Transactional
    public void toggleLike(Long postId, LikeRequestDto requestDto, Integer userId) {
        CommunityPost post = communityPostRepository.findById(postId)
                .orElseThrow(() -> new RuntimeException("게시글을 찾을 수 없습니다."));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("사용자를 찾을 수 없습니다."));

        Optional<PostLike> existingLike = postLikeRepository.findByUserIdAndPostId(userId, postId);

        if (existingLike.isPresent()) {
            PostLike postLike = existingLike.get();
            if (postLike.getLikeType() == requestDto.getLikeType()) {
                // 같은 타입이면 취소
                postLikeRepository.delete(postLike);
                updatePostLikeCounts(post, postId);
            } else {
                // 다른 타입이면 변경
                postLike.setLikeType(requestDto.getLikeType());
                postLikeRepository.save(postLike);
                updatePostLikeCounts(post, postId);
            }
        } else {
            // 새로운 좋아요/싫어요
            PostLike newLike = PostLike.builder()
                    .likeType(requestDto.getLikeType())
                    .user(user)
                    .post(post)
                    .build();
            postLikeRepository.save(newLike);
            updatePostLikeCounts(post, postId);
        }
    }

    private void updatePostLikeCounts(CommunityPost post, Long postId) {
        Long likeCount = postLikeRepository.countLikesByPostId(postId);
        Long dislikeCount = postLikeRepository.countDislikesByPostId(postId);
        
        post.setLikeCount(likeCount.intValue());
        post.setDislikeCount(dislikeCount.intValue());
        communityPostRepository.save(post);
    }

    private void setLikeStatus(CommunityPostResponseDto dto, Long postId, Integer userId) {
        Optional<PostLike> userLike = postLikeRepository.findByUserIdAndPostId(userId, postId);
        if (userLike.isPresent()) {
            dto.setIsLiked(userLike.get().getLikeType() == PostLike.LikeType.LIKE);
            dto.setIsDisliked(userLike.get().getLikeType() == PostLike.LikeType.DISLIKE);
        } else {
            dto.setIsLiked(false);
            dto.setIsDisliked(false);
        }
    }
}