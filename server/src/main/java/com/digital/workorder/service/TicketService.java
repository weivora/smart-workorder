package com.digital.workorder.service;

import com.digital.workorder.api.ApiException;
import com.digital.workorder.api.Dtos;
import com.digital.workorder.auth.CurrentUser;
import com.digital.workorder.domain.Ticket;
import com.digital.workorder.domain.TicketLog;
import com.digital.workorder.domain.User;
import com.digital.workorder.repo.TicketLogRepository;
import com.digital.workorder.repo.TicketRepository;
import com.digital.workorder.repo.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class TicketService {
    public static final String PENDING = "PENDING";
    public static final String ASSIGNED = "ASSIGNED";
    public static final String PROCESSING = "PROCESSING";
    public static final String PENDING_VERIFY = "PENDING_VERIFY";
    public static final String COMPLETED = "COMPLETED";
    public static final String CLOSED = "CLOSED";
    public static final String CANCELLED = "CANCELLED";

    private static final DateTimeFormatter NO_DATE = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final DateTimeFormatter DAY_LABEL = DateTimeFormatter.ofPattern("MM-dd");

    private final TicketRepository ticketRepository;
    private final TicketLogRepository logRepository;
    private final UserRepository userRepository;

    public TicketService(TicketRepository ticketRepository, TicketLogRepository logRepository, UserRepository userRepository) {
        this.ticketRepository = ticketRepository;
        this.logRepository = logRepository;
        this.userRepository = userRepository;
    }

    public List<Ticket> list(String status, String keyword, String scope, User user) {
        return ticketRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(t -> status == null || status.isEmpty() || "ALL".equals(status) || status.equals(t.getStatus()))
                .filter(t -> keyword == null || keyword.trim().isEmpty()
                        || contains(t.getTitle(), keyword) || contains(t.getTicketNo(), keyword)
                        || contains(t.getLocation(), keyword) || contains(t.getDescription(), keyword))
                .filter(t -> !"mine".equals(scope) || (t.getAssigneeId() != null && t.getAssigneeId().equals(user.getId())))
                .filter(t -> !"overdue".equals(scope) || isOverdue(t))
                .collect(Collectors.toList());
    }

    public Map<String, Object> detail(Long id) {
        Ticket ticket = get(id);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("ticket", ticket);
        result.put("logs", logRepository.findByTicketIdOrderByCreatedAtAsc(id));
        result.put("overdue", isOverdue(ticket));
        return result;
    }

    public Ticket get(Long id) {
        return ticketRepository.findById(id).orElseThrow(() -> ApiException.notFound("工单不存在"));
    }

    @Transactional
    public Ticket create(Dtos.CreateTicketRequest request, User user) {
        Ticket ticket = new Ticket();
        ticket.setTicketNo(nextNo());
        ticket.setTitle(request.getTitle().trim());
        ticket.setDescription(request.getDescription().trim());
        ticket.setCategory(request.getCategory());
        ticket.setPriority(request.getPriority());
        ticket.setStatus(PENDING);
        ticket.setLocation(request.getLocation());
        ticket.setReporterId(user.getId());
        ticket.setReporterName(user.getName());
        ticket.setCreatedAt(LocalDateTime.now());
        ticket.setDueAt(ticket.getCreatedAt().plusHours(slaHours(request.getPriority())));
        ticket.setAttachments(request.getAttachments());
        ticket.setSource("小程序");
        ticketRepository.save(ticket);
        log(ticket.getId(), "CREATE", user.getName(), "提交工单");
        return ticket;
    }

    @Transactional
    public Ticket assign(Long id, Long assigneeId, User user) {
        if (!CurrentUser.isAdmin(user)) {
            throw ApiException.forbidden("只有管理员或调度员可以派单");
        }
        Ticket ticket = get(id);
        if (COMPLETED.equals(ticket.getStatus()) || CLOSED.equals(ticket.getStatus())) {
            throw ApiException.badRequest("已完结工单不能重新派单");
        }
        User assignee = userRepository.findById(assigneeId)
                .orElseThrow(() -> ApiException.badRequest("维修人员不存在"));
        if (!"WORKER".equals(assignee.getRole())) {
            throw ApiException.badRequest("请选择维修人员");
        }
        ticket.setAssigneeId(assignee.getId());
        ticket.setAssigneeName(assignee.getName());
        ticket.setStatus(ASSIGNED);
        ticket.setAcceptedAt(null);
        ticketRepository.save(ticket);
        log(id, "ASSIGN", user.getName(), "派单给 " + assignee.getName());
        return ticket;
    }

    @Transactional
    public Ticket accept(Long id, User user) {
        Ticket ticket = get(id);
        if (!ASSIGNED.equals(ticket.getStatus())) {
            throw ApiException.badRequest("当前状态不能接单");
        }
        if (!CurrentUser.canOperate(user, ticket.getAssigneeId())) {
            throw ApiException.forbidden("只能接自己名下的工单");
        }
        ticket.setStatus(PROCESSING);
        ticket.setAcceptedAt(LocalDateTime.now());
        ticketRepository.save(ticket);
        log(id, "ACCEPT", user.getName(), "接单并开始处理");
        return ticket;
    }

    @Transactional
    public Ticket resolve(Long id, String remark, User user) {
        Ticket ticket = get(id);
        if (!PROCESSING.equals(ticket.getStatus()) && !ASSIGNED.equals(ticket.getStatus())) {
            throw ApiException.badRequest("当前状态不能提交完成");
        }
        if (!CurrentUser.canOperate(user, ticket.getAssigneeId())) {
            throw ApiException.forbidden("只能处理自己名下的工单");
        }
        ticket.setStatus(PENDING_VERIFY);
        ticket.setResolvedAt(LocalDateTime.now());
        ticket.setResolveRemark(remark == null ? "" : remark);
        ticketRepository.save(ticket);
        log(id, "RESOLVE", user.getName(), "提交处理结果" + (remark == null || remark.isEmpty() ? "" : "：" + remark));
        return ticket;
    }

    @Transactional
    public Ticket verify(Long id, boolean passed, String remark, Integer rating, User user) {
        Ticket ticket = get(id);
        if (!PENDING_VERIFY.equals(ticket.getStatus())) {
            throw ApiException.badRequest("当前状态不能验收");
        }
        if (!CurrentUser.isAdmin(user) && !Objects.equals(ticket.getReporterId(), user.getId())) {
            throw ApiException.forbidden("只有报修人或管理员可以验收");
        }
        if (passed) {
            ticket.setStatus(COMPLETED);
            ticket.setVerifiedAt(LocalDateTime.now());
            ticket.setRating(rating == null ? 5 : Math.max(1, Math.min(5, rating)));
            log(id, "VERIFY_PASS", user.getName(), "验收通过" + (rating == null ? "" : "，评分 " + ticket.getRating() + " 星"));
        } else {
            ticket.setStatus(PROCESSING);
            log(id, "VERIFY_REJECT", user.getName(), "验收驳回" + (remark == null || remark.isEmpty() ? "" : "：" + remark));
        }
        ticketRepository.save(ticket);
        return ticket;
    }

    @Transactional
    public Ticket close(Long id, User user) {
        if (!CurrentUser.isAdmin(user)) {
            throw ApiException.forbidden("只有管理员可以关闭工单");
        }
        Ticket ticket = get(id);
        ticket.setStatus(CLOSED);
        ticket.setClosedAt(LocalDateTime.now());
        ticketRepository.save(ticket);
        log(id, "CLOSE", user.getName(), "关闭工单");
        return ticket;
    }

    @Transactional
    public void comment(Long id, String content, User user) {
        get(id);
        log(id, "COMMENT", user.getName(), content);
    }

    public List<User> workers() {
        return userRepository.findByRoleOrderByNameAsc("WORKER");
    }

    private void log(Long ticketId, String action, String operator, String detail) {
        TicketLog log = new TicketLog();
        log.setTicketId(ticketId);
        log.setAction(action);
        log.setOperatorName(operator);
        log.setDetail(detail);
        log.setCreatedAt(LocalDateTime.now());
        logRepository.save(log);
    }

    public void addSeedLog(Long ticketId, String action, String operator, String detail, LocalDateTime time) {
        TicketLog log = new TicketLog();
        log.setTicketId(ticketId);
        log.setAction(action);
        log.setOperatorName(operator);
        log.setDetail(detail);
        log.setCreatedAt(time);
        logRepository.save(log);
    }

    private String nextNo() {
        return "WO" + LocalDate.now().format(NO_DATE) + "-" + String.format("%04d", ticketRepository.count() + 1);
    }

    private int slaHours(String priority) {
        if ("URGENT".equals(priority)) return 4;
        if ("HIGH".equals(priority)) return 8;
        if ("LOW".equals(priority)) return 48;
        return 24;
    }

    private boolean contains(String value, String keyword) {
        return value != null && value.toLowerCase().contains(keyword.trim().toLowerCase());
    }

    public boolean isOverdue(Ticket ticket) {
        return ticket.getDueAt() != null
                && !COMPLETED.equals(ticket.getStatus())
                && !CLOSED.equals(ticket.getStatus())
                && !CANCELLED.equals(ticket.getStatus())
                && ticket.getDueAt().isBefore(LocalDateTime.now());
    }

    public Map<String, Object> dashboard() {
        List<Ticket> all = ticketRepository.findAllByOrderByCreatedAtDesc();
        Map<String, Object> result = new LinkedHashMap<>();
        long pending = count(all, PENDING);
        long assigned = count(all, ASSIGNED);
        long processing = count(all, PROCESSING);
        long pendingVerify = count(all, PENDING_VERIFY);
        long completed = count(all, COMPLETED);
        long closed = count(all, CLOSED);
        long cancelled = count(all, CANCELLED);
        long overdue = all.stream().filter(this::isOverdue).count();
        long todayNew = all.stream().filter(t -> t.getCreatedAt() != null && t.getCreatedAt().toLocalDate().equals(LocalDate.now())).count();
        double avgHours = all.stream().filter(t -> t.getResolvedAt() != null && t.getCreatedAt() != null)
                .mapToLong(t -> Duration.between(t.getCreatedAt(), t.getResolvedAt()).toMinutes())
                .average().orElse(0) / 60.0;
        double satisfaction = all.stream().filter(t -> t.getRating() != null)
                .mapToInt(Ticket::getRating).average().orElse(0);
        long done = completed + closed;
        double completionRate = all.isEmpty() ? 0 : done * 100.0 / all.size();

        result.put("total", all.size());
        result.put("pending", pending);
        result.put("assigned", assigned);
        result.put("processing", processing);
        result.put("pendingVerify", pendingVerify);
        result.put("completed", completed);
        result.put("closed", closed);
        result.put("overdue", overdue);
        result.put("todayNew", todayNew);
        result.put("avgResolveHours", Math.round(avgHours * 10.0) / 10.0);
        result.put("satisfaction", Math.round(satisfaction * 10.0) / 10.0);
        result.put("completionRate", Math.round(completionRate * 10.0) / 10.0);

        List<Map<String, Object>> trend = new ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate day = LocalDate.now().minusDays(i);
            long created = all.stream().filter(t -> t.getCreatedAt() != null && t.getCreatedAt().toLocalDate().equals(day)).count();
            long finished = all.stream().filter(t -> t.getResolvedAt() != null && t.getResolvedAt().toLocalDate().equals(day)).count();
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("date", day.toString());
            item.put("label", day.format(DAY_LABEL));
            item.put("created", created);
            item.put("completed", finished);
            trend.add(item);
        }
        result.put("trend", trend);

        Map<String, Long> categories = all.stream().filter(t -> t.getCategory() != null)
                .collect(Collectors.groupingBy(Ticket::getCategory, LinkedHashMap::new, Collectors.counting()));
        List<Map<String, Object>> categoryList = new ArrayList<>();
        for (Map.Entry<String, Long> entry : categories.entrySet()) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("name", entry.getKey());
            item.put("value", entry.getValue());
            categoryList.add(item);
        }
        result.put("categories", categoryList);

        List<Map<String, Object>> statuses = new ArrayList<>();
        statuses.add(statusItem("待受理", pending, "#f59e0b"));
        statuses.add(statusItem("待接单", assigned, "#8b5cf6"));
        statuses.add(statusItem("处理中", processing, "#3b82f6"));
        statuses.add(statusItem("待验收", pendingVerify, "#06b6d4"));
        statuses.add(statusItem("已完成", completed + closed, "#10b981"));
        result.put("statuses", statuses);
        result.put("recent", all.stream().limit(6).collect(Collectors.toList()));
        return result;
    }

    private Map<String, Object> statusItem(String name, long value, String color) {
        Map<String, Object> item = new LinkedHashMap<>();
        item.put("name", name);
        item.put("value", value);
        item.put("color", color);
        return item;
    }

    private long count(List<Ticket> tickets, String status) {
        return tickets.stream().filter(t -> status.equals(t.getStatus())).count();
    }
}
