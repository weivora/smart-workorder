package com.digital.workorder.api;

import com.digital.workorder.auth.AuthService;
import com.digital.workorder.domain.User;
import com.digital.workorder.service.TicketService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/workers")
public class WorkerController {
    private final TicketService ticketService;
    private final AuthService authService;

    public WorkerController(TicketService ticketService, AuthService authService) {
        this.ticketService = ticketService;
        this.authService = authService;
    }

    @GetMapping
    public List<?> workers() {
        return ticketService.workers().stream().map(authService::publicUser).collect(Collectors.toList());
    }
}
