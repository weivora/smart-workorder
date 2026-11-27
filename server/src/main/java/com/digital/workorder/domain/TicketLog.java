package com.digital.workorder.domain;

import lombok.Data;

import javax.persistence.*;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "ticket_log", indexes = @Index(name = "idx_log_ticket", columnList = "ticketId"))
public class TicketLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long ticketId;

    @Column(nullable = false, length = 30)
    private String action;

    @Column(length = 40)
    private String operatorName;

    @Column(length = 1000)
    private String detail;

    private LocalDateTime createdAt;
}
