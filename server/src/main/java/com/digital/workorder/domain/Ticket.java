package com.digital.workorder.domain;

import lombok.Data;

import javax.persistence.*;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "ticket", indexes = {
        @Index(name = "idx_ticket_status", columnList = "status"),
        @Index(name = "idx_ticket_created", columnList = "createdAt")
})
public class Ticket {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String ticketNo;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(length = 2000)
    private String description;

    @Column(length = 40)
    private String category;

    @Column(length = 20)
    private String priority;

    @Column(nullable = false, length = 24)
    private String status;

    @Column(length = 120)
    private String location;

    private Long reporterId;
    private String reporterName;
    private Long assigneeId;
    private String assigneeName;

    private LocalDateTime createdAt;
    private LocalDateTime acceptedAt;
    private LocalDateTime resolvedAt;
    private LocalDateTime verifiedAt;
    private LocalDateTime closedAt;
    private LocalDateTime dueAt;

    private Integer rating;

    @Column(length = 1000)
    private String resolveRemark;

    @Column(length = 1500)
    private String attachments;

    @Column(length = 20)
    private String source;
}
