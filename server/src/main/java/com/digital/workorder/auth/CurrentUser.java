package com.digital.workorder.auth;

import com.digital.workorder.api.ApiException;
import com.digital.workorder.domain.User;

import javax.servlet.http.HttpServletRequest;

public final class CurrentUser {
    public static final String ATTR = "currentUser";
    public static final String TOKEN = "currentToken";

    private CurrentUser() {
    }

    public static User get(HttpServletRequest request) {
        Object user = request.getAttribute(ATTR);
        if (!(user instanceof User)) {
            throw ApiException.unauthorized("请先登录");
        }
        return (User) user;
    }

    public static boolean isAdmin(User user) {
        return "ADMIN".equals(user.getRole()) || "DISPATCHER".equals(user.getRole());
    }

    public static boolean canOperate(User user, Long assigneeId) {
        return isAdmin(user) || (user.getId() != null && user.getId().equals(assigneeId));
    }
}
