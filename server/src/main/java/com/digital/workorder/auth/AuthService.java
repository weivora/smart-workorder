package com.digital.workorder.auth;

import com.digital.workorder.api.ApiException;
import com.digital.workorder.domain.User;
import com.digital.workorder.repo.UserRepository;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final Map<String, Long> tokens = new ConcurrentHashMap<>();

    public AuthService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public Map<String, Object> login(String username, String password) {
        User user = userRepository.findByUsername(username == null ? "" : username.trim())
                .orElseThrow(() -> ApiException.unauthorized("账号或密码错误"));
        if (!user.getPassword().equals(password)) {
            throw ApiException.unauthorized("账号或密码错误");
        }
        String token = UUID.randomUUID().toString().replace("-", "");
        tokens.put(token, user.getId());
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("token", token);
        result.put("user", publicUser(user));
        return result;
    }

    public User userByToken(String token) {
        if (token == null || token.isEmpty()) {
            return null;
        }
        Long id = tokens.get(token);
        if (id == null) {
            return null;
        }
        return userRepository.findById(id).orElse(null);
    }

    public void logout(String token) {
        if (token != null) {
            tokens.remove(token);
        }
    }

    public Map<String, Object> publicUser(User user) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", user.getId());
        map.put("username", user.getUsername());
        map.put("name", user.getName());
        map.put("role", user.getRole());
        map.put("phone", user.getPhone());
        map.put("department", user.getDepartment());
        map.put("color", user.getColor());
        return map;
    }
}
