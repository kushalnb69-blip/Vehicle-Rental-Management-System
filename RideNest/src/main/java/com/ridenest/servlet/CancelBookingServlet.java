package com.ridenest.servlet;

import com.ridenest.dao.BookingDAO;
import com.ridenest.util.JsonUtil;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

/**
 * Allows a signed-in customer to cancel their own eligible booking (POST /api/bookings/cancel).
 */
public class CancelBookingServlet extends HttpServlet {
    private final BookingDAO bookingDAO = new BookingDAO();

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        HttpSession session = req.getSession(false);
        if (session == null || session.getAttribute("userId") == null) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Please sign in to cancel bookings.");
            return;
        }
        int userId = (int) session.getAttribute("userId");

        try {
            Map<?, ?> body = JsonUtil.readBody(req, Map.class);
            if (body == null || body.get("bookingId") == null) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Booking ID is required.");
                return;
            }
            int bookingId;
            try {
                Object raw = body.get("bookingId");
                bookingId = raw instanceof Number ? ((Number) raw).intValue() : Integer.parseInt(String.valueOf(raw));
            } catch (NumberFormatException e) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Invalid booking ID.");
                return;
            }

            boolean cancelled = bookingDAO.cancelCustomerBooking(bookingId, userId);
            if (!cancelled) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST,
                        "Booking could not be cancelled (either not found or already closed).");
                return;
            }
            JsonUtil.writeSuccess(resp, "Booking cancelled successfully.", null);
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Database error while cancelling booking.");
        }
    }
}
