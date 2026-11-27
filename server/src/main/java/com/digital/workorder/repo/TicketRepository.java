package com.digital.workorder.repo;

import com.digital.workorder.domain.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TicketRepository extends JpaRepository<Ticket, Long> {
    List<Ticket> findAllByOrderByCreatedAtDesc();
    List<Ticket> findByReporterIdOrderByCreatedAtDesc(Long reporterId);
    long countByCreatedAtAfter(java.time.LocalDateTime time);
}
