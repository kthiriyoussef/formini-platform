package com.example.msforum.services;

import com.example.msforum.dto.PostRequest;
import com.example.msforum.dto.PostResponse;
import java.util.List;

public interface PostService {
    PostResponse createPost(PostRequest request);

    List<PostResponse> getAllPosts();

    PostResponse getPostById(Long id);
}
