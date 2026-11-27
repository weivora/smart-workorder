package com.digital.workorder.config;

import com.digital.workorder.domain.Ticket;
import com.digital.workorder.domain.User;
import com.digital.workorder.repo.TicketLogRepository;
import com.digital.workorder.repo.TicketRepository;
import com.digital.workorder.repo.UserRepository;
import com.digital.workorder.service.TicketService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.*;

@Component
public class SeedData implements CommandLineRunner {
    private final UserRepository userRepository;
    private final TicketRepository ticketRepository;
    private final TicketLogRepository logRepository;
    private final TicketService ticketService;

    public SeedData(UserRepository userRepository, TicketRepository ticketRepository,
                    TicketLogRepository logRepository, TicketService ticketService) {
        this.userRepository = userRepository;
        this.ticketRepository = ticketRepository;
        this.logRepository = logRepository;
        this.ticketService = ticketService;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }
        User admin = user("admin", "系统管理员", "ADMIN", "信息中心", "#1d4ed8");
        User dispatcher = user("dispatcher", "周敏", "DISPATCHER", "后勤保障部", "#0891b2");
        User worker1 = user("worker1", "张伟", "WORKER", "机电维修组", "#16a34a");
        User worker2 = user("worker2", "李娜", "WORKER", "网络运维组", "#7c3aed");
        User worker3 = user("worker3", "王强", "WORKER", "综合维修组", "#ea580c");
        User reporter = user("user", "陈晨", "REPORTER", "行政部", "#db2777");

        String[] titles = {
                "A座301空调不制冷", "B座2楼打印机卡纸", "3楼办公区网络无法连接",
                "走廊照明灯持续闪烁", "东门门禁无法识别工牌", "2楼卫生间水管漏水",
                "会议室投影仪无信号", "1号电梯运行异响", "前台插座没有电",
                "财务电脑开机蓝屏", "园区绿化带需要修剪", "消防通道堆放杂物",
                "茶水间饮水机不出水", "4楼打印机无法扫描", "实验室门锁损坏",
                "地下车库照明不亮", "办公区无线网络频繁掉线", "A座大堂玻璃门闭合异常",
                "会议室空调噪音过大", "保洁间下水道返味"
        };
        String[] categories = {"办公设备", "办公设备", "网络运维", "机电维修", "安全保卫", "机电维修",
                "办公设备", "机电维修", "机电维修", "办公设备", "保洁绿化", "安全保卫",
                "办公设备", "办公设备", "安全保卫", "机电维修", "网络运维", "机电维修",
                "机电维修", "保洁绿化"};
        String[] locations = {"A座301", "B座2楼打印区", "A座3楼办公区", "A座3楼走廊", "园区东门", "B座2楼卫生间",
                "B座201会议室", "1号楼电梯厅", "A座1楼前台", "A座4楼财务室", "园区北侧绿化带", "B座消防通道",
                "A座茶水间", "B座4楼打印区", "实验楼302", "地下车库B区", "A座5楼", "A座大堂",
                "B座201会议室", "A座保洁间"};
        String[] priorities = {"HIGH", "NORMAL", "URGENT", "NORMAL", "HIGH", "URGENT",
                "NORMAL", "HIGH", "LOW", "HIGH", "LOW", "NORMAL",
                "NORMAL", "LOW", "HIGH", "NORMAL", "HIGH", "NORMAL",
                "LOW", "NORMAL"};
        String[] descriptions = {
                "空调开机后只出风不制冷，设置温度 20 度，室温仍在 29 度左右。",
                "打印文件时连续卡纸，取出纸张后仍提示卡纸，影响部门报销材料打印。",
                "电脑显示已连接 Wi-Fi，但无法打开网页，重启路由后仍然异常。",
                "走廊顶部两盏灯不停闪烁，夜间加班时影响通行。",
                "工牌靠近门禁无反应，其他同事可以正常刷卡。",
                "卫生间洗手台下方水管滴水，地面已经积水。",
                "会议室投影仪连接笔记本后提示无信号，换线后仍未恢复。",
                "电梯运行时轿厢内有明显金属摩擦声，建议尽快检查。",
                "前台接待区插座无电，无法给访客设备充电。",
                "财务电脑开机后蓝屏，重复启动仍进入蓝屏页面。",
                "北侧绿化带灌木过高，遮挡园区监控视线。",
                "消防通道拐角处堆放纸箱，影响紧急疏散。",
                "饮水机指示灯亮但不出水，已尝试重新启动。",
                "打印机扫描功能报错，提示无法连接扫描组件。",
                "实验室门禁锁无法闭合，存在物品保管风险。",
                "地下车库 B 区照明灯大面积不亮，夜间视线很差。",
                "5 楼办公区无线网络每隔几分钟断一次，视频会议受影响。",
                "大堂玻璃门关闭速度过快，存在夹人风险。",
                "会议室空调运行噪音明显，影响会议收音。",
                "保洁间下水道返味，已开窗通风但仍未改善。"
        };

        Random random = new Random(20261112L);
        User[] workers = {worker1, worker2, worker3};
        LocalDateTime now = LocalDateTime.now();
        for (int i = 0; i < 36; i++) {
            int idx = i % titles.length;
            Ticket t = new Ticket();
            t.setTicketNo("WO" + String.format("202611%02d", 3 + (i % 10)) + "-" + String.format("%04d", i + 1));
            t.setTitle(titles[idx]);
            t.setDescription(descriptions[idx]);
            t.setCategory(categories[idx]);
            t.setPriority(priorities[idx]);
            t.setLocation(locations[idx]);
            t.setReporterId(reporter.getId());
            t.setReporterName(reporter.getName());
            t.setSource(i % 4 == 0 ? "后台录入" : "小程序");
            LocalDateTime created = now.minusDays(random.nextInt(9)).minusHours(random.nextInt(8)).minusMinutes(random.nextInt(50));
            t.setCreatedAt(created);
            int sla = "URGENT".equals(t.getPriority()) ? 4 : "HIGH".equals(t.getPriority()) ? 8 : "LOW".equals(t.getPriority()) ? 48 : 24;
            t.setDueAt(created.plusHours(sla));

            int mode = i % 10;
            User worker = workers[i % workers.length];
            if (mode >= 2) {
                t.setAssigneeId(worker.getId());
                t.setAssigneeName(worker.getName());
            }
            if (mode == 0 || mode == 1) {
                t.setStatus(TicketService.PENDING);
            } else if (mode == 2) {
                t.setStatus(TicketService.ASSIGNED);
            } else if (mode == 3 || mode == 4) {
                t.setStatus(TicketService.PROCESSING);
                t.setAcceptedAt(created.plusHours(1));
            } else if (mode == 5) {
                t.setStatus(TicketService.PENDING_VERIFY);
                t.setAcceptedAt(created.plusHours(1));
                t.setResolvedAt(created.plusHours(5 + random.nextInt(8)));
                t.setResolveRemark("已现场处理并完成测试，请报修人确认。");
            } else if (mode == 6 || mode == 7 || mode == 8) {
                t.setStatus(TicketService.COMPLETED);
                t.setAcceptedAt(created.plusHours(1));
                t.setResolvedAt(created.plusHours(5 + random.nextInt(8)));
                t.setVerifiedAt(t.getResolvedAt().plusHours(2));
                t.setRating(4 + random.nextInt(2));
                t.setResolveRemark("故障已排除，设备恢复正常。");
            } else {
                t.setStatus(TicketService.CLOSED);
                t.setAcceptedAt(created.plusHours(1));
                t.setResolvedAt(created.plusHours(4 + random.nextInt(6)));
                t.setVerifiedAt(t.getResolvedAt().plusHours(3));
                t.setClosedAt(t.getVerifiedAt().plusHours(4));
                t.setRating(5);
                t.setResolveRemark("已完成处理，报修人确认关闭。");
            }
            if (!TicketService.COMPLETED.equals(t.getStatus()) && !TicketService.CLOSED.equals(t.getStatus())) {
                if (i == 5 || i == 16 || i == 27) {
                    t.setDueAt(now.minusHours(1 + random.nextInt(8)));
                } else {
                    t.setDueAt(now.plusHours(2 + random.nextInt(30)));
                }
            }
            ticketRepository.save(t);

            ticketService.addSeedLog(t.getId(), "CREATE", reporter.getName(), "提交工单", created);
            if (t.getAssigneeId() != null) {
                ticketService.addSeedLog(t.getId(), "ASSIGN", dispatcher.getName(), "派单给 " + t.getAssigneeName(), created.plusMinutes(20));
            }
            if (t.getAcceptedAt() != null) {
                ticketService.addSeedLog(t.getId(), "ACCEPT", t.getAssigneeName(), "接单并开始处理", t.getAcceptedAt());
            }
            if (t.getResolvedAt() != null) {
                ticketService.addSeedLog(t.getId(), "RESOLVE", t.getAssigneeName(), "提交处理结果：" + t.getResolveRemark(), t.getResolvedAt());
            }
            if (t.getVerifiedAt() != null) {
                ticketService.addSeedLog(t.getId(), "VERIFY_PASS", reporter.getName(), "验收通过，评分 " + t.getRating() + " 星", t.getVerifiedAt());
            }
            if (t.getClosedAt() != null) {
                ticketService.addSeedLog(t.getId(), "CLOSE", admin.getName(), "关闭工单", t.getClosedAt());
            }
            if (i % 5 == 0) {
                ticketService.addSeedLog(t.getId(), "COMMENT", dispatcher.getName(), "已联系报修人确认现场情况。", created.plusMinutes(45));
            }
        }
        System.out.println("Seed data ready: users=" + userRepository.count() + ", tickets=" + ticketRepository.count() + ", logs=" + logRepository.count());
    }

    private User user(String username, String name, String role, String dept, String color) {
        User u = new User();
        u.setUsername(username);
        u.setPassword("123456");
        u.setName(name);
        u.setRole(role);
        u.setDepartment(dept);
        u.setPhone("1380000" + String.format("%04d", Math.abs(username.hashCode()) % 10000));
        u.setColor(color);
        return userRepository.save(u);
    }
}
