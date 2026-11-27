package com.digital.workorder.api;

import com.digital.workorder.auth.CurrentUser;
import com.digital.workorder.domain.Ticket;
import com.digital.workorder.domain.User;
import com.digital.workorder.service.TicketService;
import org.springframework.web.bind.annotation.*;

import javax.servlet.http.HttpServletRequest;
import javax.validation.Valid;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {
    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @GetMapping
    public List<Ticket> list(@RequestParam(required = false) String status,
                             @RequestParam(required = false) String keyword,
                             @RequestParam(required = false) String scope,
                             HttpServletRequest request) {
        return ticketService.list(status, keyword, scope, CurrentUser.get(request));
    }

    @GetMapping("/{id}")
    public Map<String, Object> detail(@PathVariable Long id) {
        return ticketService.detail(id);
    }

    @PostMapping
    public Ticket create(@Valid @RequestBody Dtos.CreateTicketRequest body, HttpServletRequest request) {
        return ticketService.create(body, CurrentUser.get(request));
    }

    @PostMapping("/{id}/assign")
    public Ticket assign(@PathVariable Long id, @RequestBody Dtos.ActionRequest body, HttpServletRequest request) {
        if (body.getAssigneeId() == null) {
            throw ApiException.badRequest("请选择维修人员");
        }
        return ticketService.assign(id, body.getAssigneeId(), CurrentUser.get(request));
    }

    @PostMapping("/{id}/accept")
    public Ticket accept(@PathVariable Long id, HttpServletRequest request) {
        return ticketService.accept(id, CurrentUser.get(request));
    }

    @PostMapping("/{id}/resolve")
    public Ticket resolve(@PathVariable Long id, @RequestBody(required = false) Dtos.ActionRequest body,
                          HttpServletRequest request) {
        return ticketService.resolve(id, body == null ? "" : body.getRemark(), CurrentUser.get(request));
    }

    @PostMapping("/{id}/verify")
    public Ticket verify(@PathVariable Long id, @RequestBody Dtos.ActionRequest body, HttpServletRequest request) {
        boolean passed = body.getPassed() == null || body.getPassed();
        return ticketService.verify(id, passed, body.getRemark(), body.getRating(), CurrentUser.get(request));
    }

    @PostMapping("/{id}/close")
    public Ticket close(@PathVariable Long id, HttpServletRequest request) {
        return ticketService.close(id, CurrentUser.get(request));
    }

    @PostMapping("/{id}/comments")
    public Map<String, Object> comment(@PathVariable Long id, @Valid @RequestBody Dtos.CommentRequest body,
                                       HttpServletRequest request) {
        ticketService.comment(id, body.getContent(), CurrentUser.get(request));
        return Collections.singletonMap("ok", true);
    }

    @GetMapping("/workers/list")
    public List<User> workers() {
        return ticketService.workers();
    }
}
