package com.example.msforum.services;

import com.example.msforum.dto.CommentRequest;
import com.example.msforum.dto.CommentResponse;
import java.util.List;

public interface CommentService {
    CommentResponse addComment(Long postId, CommentRequest request);

    List<CommentResponse> getCommentsByPost(Long postId);
}
