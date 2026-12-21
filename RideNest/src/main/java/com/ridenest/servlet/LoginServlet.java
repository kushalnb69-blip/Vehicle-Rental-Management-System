package com.ridenest.servlet;

import com.ridenest.dao.UserDAO;
import com.ridenest.model.User;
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
import java.util.HashMap;
import java.util.Map;

/**
 * Authenticates customers (POST /api/login) and exposes current session state (GET /api/login).
 */
public class LoginServlet extends HttpServlet {
    private final UserDAO userDAO = new UserDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null) {
            JsonUtil.writeSuccess(resp, "Not signed in.", Map.of("authenticated", false));
            return;
        }
        String role = (String) session.getAttribute("role");
        Map<String, Object> data = new HashMap<>();
        data.put("authenticated", true);
        data.put("role", role);
        data.put("userId", session.getAttribute("userId"));
        data.put("fullName", session.getAttribute("fullName"));
        data.put("email", session.getAttribute("email"));
        JsonUtil.writeSuccess(resp, "Active session.", data);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        try {
            Map<?, ?> body = JsonUtil.readBody(req, Map.class);
            if (body == null) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Invalid JSON request body.");
                return;
            }

            String email = ValidationUtil.clean((String) body.get("email")).toLowerCase();
            String password = body.get("password") == null ? "" : String.valueOf(body.get("password"));

            if (!ValidationUtil.isValidEmail(email) || password.isEmpty()) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Email and password are required.");
                return;
            }

            User user = userDAO.findByEmail(email);
            if (user == null || !PasswordUtil.verifyPassword(password, user.getPasswordHash())) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Invalid email or password.");
                return;
            }

            // Rotate session ID on login to prevent session fixation
            HttpSession oldSession = req.getSession(false);
            if (oldSession != null) {
                oldSession.invalidate();
            }
            HttpSession session = req.getSession(true);
            session.setAttribute("userId", user.getUserId());
            session.setAttribute("fullName", user.getFullName());
            session.setAttribute("email", user.getEmail());
            session.setAttribute("role", "CUSTOMER");

            user.setPasswordHash(null);
            JsonUtil.writeSuccess(resp, "Signed in successfully.", user);
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Database error during login.");
        }
    }
}
