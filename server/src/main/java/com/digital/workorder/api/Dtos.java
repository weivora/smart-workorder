package com.digital.workorder.api;

import lombok.Data;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;

public class Dtos {

    @Data
    public static class LoginRequest {
        @NotBlank
        private String username;
        @NotBlank
        private String password;
    }

    @Data
    public static class CreateTicketRequest {
        @NotBlank
        @Size(max = 120)
        private String title;
        @NotBlank
        @Size(max = 2000)
        private String description;
        @NotBlank
        private String category;
        @NotBlank
        private String priority;
        @NotBlank
        private String location;
        private String attachments;
    }

    @Data
    public static class ActionRequest {
        private Long assigneeId;
        private String remark;
        private Boolean passed;
        private Integer rating;
    }

    @Data
    public static class CommentRequest {
        @NotBlank
        @Size(max = 1000)
        private String content;
    }
}
