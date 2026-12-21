package com.ridenest.servlet;

import com.ridenest.dao.UserDAO;
import com.ridenest.model.Admin;
import com.ridenest.util.JsonUtil;
import com.ridenest.util.PasswordUtil;
import com.ridenest.util.ValidationUtil;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

/**
 * Authenticates administrators against the `admins` table (POST /api/admin/login).
 * Uses BCrypt verification and rotates session ID on login.
 */
public class AdminLoginServlet extends HttpServlet {
    private final UserDAO userDAO = new UserDAO();

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        try {
            Map<?, ?> body = JsonUtil.readBody(req, Map.class);
            if (body == null) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Invalid JSON request body.");
                return;
            }

            String username = ValidationUtil.clean((String) body.get("username")).toLowerCase();
            String password = body.get("password") == null ? "" : String.valueOf(body.get("password"));

            if (username.isEmpty() || password.isEmpty()) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Username and password are required.");
                return;
            }

            Admin admin = userDAO.findAdminByUsername(username);
            if (admin == null || !PasswordUtil.verifyPassword(password, admin.getPasswordHash())) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Invalid administrator credentials.");
                return;
            }

            HttpSession oldSession = req.getSession(false);
            if (oldSession != null) {
                oldSession.invalidate();
            }
            HttpSession session = req.getSession(true);
            session.setAttribute("adminId", admin.getAdminId());
            session.setAttribute("adminUsername", admin.getUsername());
            session.setAttribute("role", "ADMIN");

            JsonUtil.writeSuccess(resp, "Admin sign-in successful.",
                    Map.of("adminId", admin.getAdminId(), "username", admin.getUsername(), "role", "ADMIN"));
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Database error during admin login.");
        }
    }
}
