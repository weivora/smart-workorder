package com.digital.workorder.repo;

import com.digital.workorder.domain.TicketLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TicketLogRepository extends JpaRepository<TicketLog, Long> {
    List<TicketLog> findByTicketIdOrderByCreatedAtAsc(Long ticketId);
}
