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
import java.util.Map;

/**
 * Customer profile management:
 *   GET  /api/profile          -> returns profile data (without password hash)
 *   PUT  /api/profile          -> updates full name and phone number
 *   POST /api/profile/password -> verifies current password and saves new BCrypt hash
 */
public class ProfileServlet extends HttpServlet {
    private final UserDAO userDAO = new UserDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userId") == null) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Please sign in.");
            return;
        }
        int userId = (int) session.getAttribute("userId");
        try {
            User user = userDAO.findById(userId, false);
            if (user == null) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Account not found.");
                return;
            }
            JsonUtil.writeSuccess(resp, "Profile loaded.", user);
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Database error.");
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userId") == null) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Please sign in.");
            return;
        }
        int userId = (int) session.getAttribute("userId");

        try {
            Map<?, ?> body = JsonUtil.readBody(req, Map.class);
            String fullName = body == null ? "" : ValidationUtil.clean((String) body.get("fullName"));
            String phone = body == null ? "" : ValidationUtil.clean((String) body.get("phone"));

            if (fullName.length() < 2 || !ValidationUtil.isValidPhone(phone)) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Enter a valid name and phone number.");
                return;
            }
            userDAO.updateProfile(userId, fullName, phone);
            session.setAttribute("fullName", fullName);
            JsonUtil.writeSuccess(resp, "Profile updated.", userDAO.findById(userId, false));
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Database error.");
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userId") == null) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Please sign in.");
            return;
        }
        int userId = (int) session.getAttribute("userId");

        try {
            Map<?, ?> body = JsonUtil.readBody(req, Map.class);
            String currentPassword = body == null || body.get("currentPassword") == null
                    ? "" : String.valueOf(body.get("currentPassword"));
            String newPassword = body == null || body.get("newPassword") == null
                    ? "" : String.valueOf(body.get("newPassword"));
            String confirmPassword = body == null || body.get("confirmPassword") == null
                    ? "" : String.valueOf(body.get("confirmPassword"));

            if (!ValidationUtil.isValidPassword(newPassword) || !newPassword.equals(confirmPassword)) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST,
                        "New password must be at least 8 characters and match confirmation.");
                return;
            }

            User user = userDAO.findById(userId, true);
            if (user == null || !PasswordUtil.verifyPassword(currentPassword, user.getPasswordHash())) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Current password is incorrect.");
                return;
            }

            userDAO.updatePassword(userId, PasswordUtil.hashPassword(newPassword));
            JsonUtil.writeSuccess(resp, "Password updated successfully.", null);
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Database error.");
        }
    }
}
