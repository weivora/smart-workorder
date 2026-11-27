package com.digital.workorder.api;

import com.digital.workorder.auth.AuthService;
import com.digital.workorder.auth.CurrentUser;
import com.digital.workorder.domain.User;
import org.springframework.web.bind.annotation.*;

import javax.servlet.http.HttpServletRequest;
import javax.validation.Valid;
import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@Valid @RequestBody Dtos.LoginRequest request) {
        return authService.login(request.getUsername(), request.getPassword());
    }

    @GetMapping("/auth/me")
    public Map<String, Object> me(HttpServletRequest request) {
        User user = CurrentUser.get(request);
        return Collections.singletonMap("user", authService.publicUser(user));
    }

    @PostMapping("/auth/logout")
    public Map<String, Object> logout(HttpServletRequest request) {
        authService.logout((String) request.getAttribute(CurrentUser.TOKEN));
        return Collections.singletonMap("ok", true);
    }

    @GetMapping("/health")
    public Map<String, Object> health() {
        return Collections.singletonMap("status", "UP");
    }
}
