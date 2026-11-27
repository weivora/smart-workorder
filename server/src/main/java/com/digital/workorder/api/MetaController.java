package com.digital.workorder.api;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;

@RestController
@RequestMapping("/api/meta")
public class MetaController {

    @GetMapping
    public Map<String, Object> meta() {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("categories", Arrays.asList("办公设备", "网络运维", "机电维修", "保洁绿化", "安全保卫", "其他"));
        result.put("priorities", items(
                item("URGENT", "紧急"), item("HIGH", "高"),
                item("NORMAL", "普通"), item("LOW", "低")));
        result.put("statuses", items(
                item("PENDING", "待受理"), item("ASSIGNED", "待接单"),
                item("PROCESSING", "处理中"), item("PENDING_VERIFY", "待验收"),
                item("COMPLETED", "已完成"), item("CLOSED", "已关闭")));
        return result;
    }

    private Map<String, String> item(String value, String label) {
        Map<String, String> map = new LinkedHashMap<>();
        map.put("value", value);
        map.put("label", label);
        return map;
    }

    private List<Map<String, String>> items(Map<String, String>... values) {
        return Arrays.asList(values);
    }
}
