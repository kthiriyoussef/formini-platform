package com.example.msforum.services.impl;

import com.example.msforum.dto.PostRequest;
import com.example.msforum.dto.PostResponse;
import com.example.msforum.entities.Post;
import com.example.msforum.exception.ResourceNotFoundException;
import com.example.msforum.repositories.PostRepository;
import com.example.msforum.services.PostService;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class PostServiceImpl implements PostService {

    private final PostRepository postRepository;

    public PostServiceImpl(PostRepository postRepository) {
        this.postRepository = postRepository;
    }

    @Override
    public PostResponse createPost(PostRequest request) {
        Post post = new Post();
        post.setUserId(request.getUserId());
        post.setFormationId(request.getFormationId());
        post.setTitle(request.getTitle());
        post.setContent(request.getContent());
        Post saved = postRepository.save(post);
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PostResponse> getAllPosts() {
        return postRepository.findAll().stream().map(this::toResponse).collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public PostResponse getPostById(Long id) {
        Post post = postRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Post not found with id " + id));
        return toResponse(post);
    }

    private PostResponse toResponse(Post post) {
        return PostResponse.builder()
            .id(post.getId())
            .userId(post.getUserId())
            .formationId(post.getFormationId())
            .title(post.getTitle())
            .content(post.getContent())
            .createdAt(post.getCreatedAt())
            .build();
    }
}
