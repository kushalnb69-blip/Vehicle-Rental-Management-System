package com.ridenest.servlet;

import com.ridenest.dao.BookingDAO;
import com.ridenest.dao.PaymentDAO;
import com.ridenest.dao.UserDAO;
import com.ridenest.dao.VehicleDAO;
import com.ridenest.model.Vehicle;
import com.ridenest.util.BookingConflictException;
import com.ridenest.util.JsonUtil;
import com.ridenest.util.ValidationUtil;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.Map;

/**
 * Protected Admin Dashboard REST API (/api/admin/*).
 * Routes:
 *   GET    /api/admin/overview          -> KPI summary stats
 *   GET    /api/admin/vehicles          -> all vehicles
 *   POST   /api/admin/vehicles          -> add vehicle
 *   PUT    /api/admin/vehicles/{id}     -> update vehicle
 *   DELETE /api/admin/vehicles/{id}     -> delete vehicle
 *   GET    /api/admin/bookings          -> all bookings
 *   PUT    /api/admin/bookings/{id}     -> approve/reject/cancel/complete booking
 *   GET    /api/admin/customers         -> all registered customers
 *   GET    /api/admin/payments          -> all payment records
 *   PUT    /api/admin/payments/{id}     -> update payment status
 */
public class AdminServlet extends HttpServlet {
    private final VehicleDAO vehicleDAO = new VehicleDAO();
    private final BookingDAO bookingDAO = new BookingDAO();
    private final UserDAO userDAO = new UserDAO();
    private final PaymentDAO paymentDAO = new PaymentDAO();

    private boolean isAuthorizedAdmin(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        HttpSession session = req.getSession(false);
        if (session == null || !"ADMIN".equals(session.getAttribute("role"))) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Admin access required.");
            return false;
        }
        return true;
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        if (!isAuthorizedAdmin(req, resp)) return;
        String path = req.getPathInfo() == null ? "/overview" : req.getPathInfo();

        try {
            switch (path) {
                case "/overview" -> {
                    Map<String, Object> stats = new HashMap<>(bookingDAO.getDashboardStats());
                    stats.put("totalVehicles", vehicleDAO.countVehicles());
                    stats.put("totalCustomers", userDAO.countCustomers());
                    JsonUtil.writeSuccess(resp, "Overview loaded.", stats);
                }
                case "/vehicles" -> JsonUtil.writeSuccess(resp, "Vehicles loaded.",
                        vehicleDAO.findVehicles(null, null, null, null, null, null, null, null));
                case "/bookings" -> JsonUtil.writeSuccess(resp, "Bookings loaded.", bookingDAO.findAllBookings());
                case "/customers" -> JsonUtil.writeSuccess(resp, "Customers loaded.", userDAO.findAllCustomers());
                case "/payments" -> JsonUtil.writeSuccess(resp, "Payments loaded.", paymentDAO.findAllPayments());
                default -> JsonUtil.writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Unknown admin endpoint.");
            }
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Database error: " + e.getMessage());
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        if (!isAuthorizedAdmin(req, resp)) return;
        String path = req.getPathInfo() == null ? "" : req.getPathInfo();

        if (!"/vehicles".equals(path)) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Endpoint not found.");
            return;
        }

        try {
            Vehicle vehicle = parseVehiclePayload(req);
            int id = vehicleDAO.addVehicle(vehicle);
            vehicle.setVehicleId(id);
            JsonUtil.writeCreated(resp, "Vehicle added to fleet.", vehicle);
        } catch (IllegalArgumentException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Could not add vehicle.");
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        if (!isAuthorizedAdmin(req, resp)) return;
        String path = req.getPathInfo() == null ? "" : req.getPathInfo();

        try {
            if (path.startsWith("/vehicles/")) {
                int id = Integer.parseInt(path.substring("/vehicles/".length()));
                Vehicle vehicle = parseVehiclePayload(req);
                vehicle.setVehicleId(id);
                if (!vehicleDAO.updateVehicle(vehicle)) {
                    JsonUtil.writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Vehicle not found.");
                    return;
                }
                JsonUtil.writeSuccess(resp, "Vehicle updated.", vehicle);
            } else if (path.startsWith("/bookings/")) {
                int id = Integer.parseInt(path.substring("/bookings/".length()));
                Map<?, ?> body = JsonUtil.readBody(req, Map.class);
                String status = body == null ? "" : ValidationUtil.clean((String) body.get("bookingStatus")).toUpperCase();
                if (!ValidationUtil.VALID_BOOKING_STATUSES.contains(status)) {
                    JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Invalid booking status.");
                    return;
                }
                if (!bookingDAO.updateBookingStatus(id, status)) {
                    JsonUtil.writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Booking not found.");
                    return;
                }
                JsonUtil.writeSuccess(resp, "Booking status updated to " + status + ".", null);
            } else if (path.startsWith("/payments/")) {
                int id = Integer.parseInt(path.substring("/payments/".length()));
                Map<?, ?> body = JsonUtil.readBody(req, Map.class);
                String status = body == null ? "" : ValidationUtil.clean((String) body.get("paymentStatus")).toUpperCase();
                if (!ValidationUtil.VALID_PAYMENT_STATUSES.contains(status)) {
                    JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Invalid payment status.");
                    return;
                }
                if (!paymentDAO.updatePaymentStatus(id, status)) {
                    JsonUtil.writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Payment record not found.");
                    return;
                }
                JsonUtil.writeSuccess(resp, "Payment status updated to " + status + ".", null);
            } else {
                JsonUtil.writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Endpoint not found.");
            }
        } catch (NumberFormatException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Invalid numeric resource ID.");
        } catch (IllegalArgumentException | BookingConflictException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_CONFLICT, e.getMessage());
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, "Database error.");
        }
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        if (!isAuthorizedAdmin(req, resp)) return;
        String path = req.getPathInfo() == null ? "" : req.getPathInfo();

        if (!path.startsWith("/vehicles/")) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Endpoint not found.");
            return;
        }
        try {
            int id = Integer.parseInt(path.substring("/vehicles/".length()));
            if (!vehicleDAO.deleteVehicle(id)) {
                JsonUtil.writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Vehicle not found.");
                return;
            }
            JsonUtil.writeSuccess(resp, "Vehicle deleted.", null);
        } catch (NumberFormatException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Invalid vehicle ID.");
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_CONFLICT,
                    "Cannot delete vehicle because existing bookings reference it.");
        }
    }

    private Vehicle parseVehiclePayload(HttpServletRequest req) throws IOException {
        Map<?, ?> body = JsonUtil.readBody(req, Map.class);
        if (body == null) {
            throw new IllegalArgumentException("Invalid JSON payload.");
        }

        String name = ValidationUtil.clean((String) body.get("vehicleName"));
        String brand = ValidationUtil.clean((String) body.get("brand"));
        String category = ValidationUtil.clean((String) body.get("category"));
        String description = ValidationUtil.clean((String) body.get("description"));
        String fuelType = ValidationUtil.clean((String) body.get("fuelType"));
        String transmission = ValidationUtil.clean((String) body.get("transmission"));
        String imageUrl = ValidationUtil.clean((String) body.get("imageUrl"));
        String status = ValidationUtil.clean((String) body.get("availabilityStatus")).toUpperCase();

        if (name.isEmpty() || brand.isEmpty() || category.isEmpty() || fuelType.isEmpty() || transmission.isEmpty()) {
            throw new IllegalArgumentException("All required vehicle fields must be filled.");
        }
        if (!ValidationUtil.VALID_AVAILABILITY_STATUSES.contains(status)) {
            status = "AVAILABLE";
        }
        if (!ValidationUtil.isSafeImageUrl(imageUrl)) {
            imageUrl = "images/creta.jpg";
        }

        BigDecimal price;
        int seats;
        try {
            price = new BigDecimal(String.valueOf(body.get("pricePerDay")));
            if (price.compareTo(BigDecimal.ZERO) <= 0) {
                throw new IllegalArgumentException("Price per day must be greater than zero.");
            }
            Object rawSeats = body.get("seatingCapacity");
            seats = rawSeats instanceof Number ? ((Number) rawSeats).intValue() : Integer.parseInt(String.valueOf(rawSeats));
            if (seats < 1) {
                throw new IllegalArgumentException("Seating capacity must be at least 1.");
            }
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Price and seating capacity must be valid numbers.");
        }

        return new Vehicle(0, name, brand, category, description, price, fuelType, transmission, seats, imageUrl, status);
    }
}
