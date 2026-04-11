package com.example.msforum.services.impl;

import com.example.msforum.dto.CommentRequest;
import com.example.msforum.dto.CommentResponse;
import com.example.msforum.entities.Comment;
import com.example.msforum.entities.Post;
import com.example.msforum.exception.ResourceNotFoundException;
import com.example.msforum.repositories.CommentRepository;
import com.example.msforum.repositories.PostRepository;
import com.example.msforum.services.CommentService;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class CommentServiceImpl implements CommentService {

    private final CommentRepository commentRepository;
    private final PostRepository postRepository;

    public CommentServiceImpl(CommentRepository commentRepository, PostRepository postRepository) {
        this.commentRepository = commentRepository;
        this.postRepository = postRepository;
    }

    @Override
    public CommentResponse addComment(Long postId, CommentRequest request) {
        Post post = postRepository.findById(postId)
            .orElseThrow(() -> new ResourceNotFoundException("Post not found with id " + postId));
        Comment comment = new Comment();
        comment.setPost(post);
        comment.setUserId(request.getUserId());
        comment.setContent(request.getContent());
        Comment saved = commentRepository.save(comment);
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<CommentResponse> getCommentsByPost(Long postId) {
        return commentRepository.findByPostIdOrderByCreatedAtAsc(postId).stream()
            .map(this::toResponse)
            .collect(Collectors.toList());
    }

    private CommentResponse toResponse(Comment comment) {
        return CommentResponse.builder()
            .id(comment.getId())
            .postId(comment.getPost().getId())
            .userId(comment.getUserId())
            .content(comment.getContent())
            .createdAt(comment.getCreatedAt())
            .build();
    }
}
