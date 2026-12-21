package com.ridenest.servlet;

import com.ridenest.dao.BookingDAO;
import com.ridenest.model.Booking;
import com.ridenest.util.BookingConflictException;
import com.ridenest.util.JsonUtil;
import com.ridenest.util.ValidationUtil;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.sql.Date;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Handles customer booking history (GET /api/bookings) and booking creation (POST /api/bookings).
 * Recalculates total rental price on the server and checks date overlap inside a SQL transaction.
 */
public class BookingServlet extends HttpServlet {
    private final BookingDAO bookingDAO = new BookingDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userId") == null) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Please sign in to view bookings.");
            return;
        }
        int userId = (int) session.getAttribute("userId");
        try {
            List<Booking> bookings = bookingDAO.findByUserId(userId);
            JsonUtil.writeSuccess(resp, "Bookings loaded.", bookings);
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Database error while loading bookings.");
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userId") == null) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Please sign in to create a booking.");
            return;
        }
        int userId = (int) session.getAttribute("userId");

        try {
            Map<?, ?> body = JsonUtil.readBody(req, Map.class);
            if (body == null) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Invalid JSON request body.");
                return;
            }

            int vehicleId;
            try {
                Object rawId = body.get("vehicleId");
                vehicleId = rawId instanceof Number ? ((Number) rawId).intValue() : Integer.parseInt(String.valueOf(rawId));
            } catch (Exception e) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Please select a valid vehicle.");
                return;
            }

            String pickupStr = ValidationUtil.clean((String) body.get("pickupDate"));
            String returnStr = ValidationUtil.clean((String) body.get("returnDate"));
            String pickupLocation = ValidationUtil.clean((String) body.get("pickupLocation"));
            String paymentMethod = ValidationUtil.clean((String) body.get("paymentMethod"));

            if (pickupLocation.length() < 3) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Please provide a pickup location.");
                return;
            }
            if (!ValidationUtil.VALID_PAYMENT_METHODS.contains(paymentMethod)) {
                paymentMethod = "Pay on Pickup";
            }

            LocalDate pickupLocal;
            LocalDate returnLocal;
            try {
                pickupLocal = LocalDate.parse(pickupStr);
                returnLocal = LocalDate.parse(returnStr);
            } catch (Exception e) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Pickup and return dates must be YYYY-MM-DD.");
                return;
            }

            if (pickupLocal.isBefore(LocalDate.now())) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Pickup date cannot be in the past.");
                return;
            }
            if (!returnLocal.isAfter(pickupLocal)) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Return date must be after the pickup date.");
                return;
            }

            Booking created = bookingDAO.createBookingTransactional(
                    userId,
                    vehicleId,
                    Date.valueOf(pickupLocal),
                    Date.valueOf(returnLocal),
                    pickupLocation,
                    paymentMethod
            );
            JsonUtil.writeCreated(resp, "Booking submitted successfully.", created);
        } catch (BookingConflictException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_CONFLICT, e.getMessage());
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Database error while creating your booking.");
        }
    }
}
