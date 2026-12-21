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

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

/**
 * Handles customer registration (POST /api/register).
 * Validates all fields on the server and hashes passwords using BCrypt.
 */
public class RegisterServlet extends HttpServlet {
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

            String fullName = ValidationUtil.clean((String) body.get("fullName"));
            String email = ValidationUtil.clean((String) body.get("email")).toLowerCase();
            String phone = ValidationUtil.clean((String) body.get("phone"));
            String password = body.get("password") == null ? "" : String.valueOf(body.get("password"));
            String confirmPassword = body.get("confirmPassword") == null ? "" : String.valueOf(body.get("confirmPassword"));

            if (fullName.length() < 2) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Please enter your full name.");
                return;
            }
            if (!ValidationUtil.isValidEmail(email)) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Please enter a valid email address.");
                return;
            }
            if (!ValidationUtil.isValidPhone(phone)) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Please enter a valid phone number.");
                return;
            }
            if (!ValidationUtil.isValidPassword(password)) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Password must be at least 8 characters.");
                return;
            }
            if (!password.equals(confirmPassword)) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Passwords do not match.");
                return;
            }
            if (userDAO.emailExists(email)) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_CONFLICT, "An account with this email already exists.");
                return;
            }

            User user = new User();
            user.setFullName(fullName);
            user.setEmail(email);
            user.setPhone(phone);
            user.setPasswordHash(PasswordUtil.hashPassword(password));

            int userId = userDAO.registerUser(user);
            user.setUserId(userId);
            user.setPasswordHash(null);

            JsonUtil.writeCreated(resp, "Account created successfully. Please sign in.", user);
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Database error while creating your account.");
        }
    }
}
