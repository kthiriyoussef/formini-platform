package com.example.msforum.dto;

import java.time.LocalDateTime;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class PostResponse {
    private Long id;
    private Long userId;
    private Long formationId;
    private String title;
    private String content;
    private LocalDateTime createdAt;
}
