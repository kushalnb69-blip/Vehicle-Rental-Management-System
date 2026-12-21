package com.ridenest.dao;

import com.ridenest.model.Booking;
import com.ridenest.util.BookingConflictException;
import com.ridenest.util.DBConnection;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Data Access Object for `bookings` table.
 * Implements transactional booking creation using row locking (SELECT ... FOR UPDATE)
 * to prevent double-booking race conditions when two customers select overlapping dates.
 */
public class BookingDAO {

    /**
     * Checks date-based availability for a vehicle across [pickupDate, returnDate).
     * Overlap condition: existing.pickup_date < requested.return_date
     *                AND existing.return_date > requested.pickup_date
     */
    public boolean isVehicleAvailable(int vehicleId, Date pickupDate, Date returnDate) throws SQLException {
        String sql = "SELECT COUNT(*) FROM bookings " +
                "WHERE vehicle_id = ? " +
                "  AND booking_status IN ('PENDING', 'CONFIRMED') " +
                "  AND pickup_date < ? " +
                "  AND return_date > ?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, vehicleId);
            ps.setDate(2, returnDate);
            ps.setDate(3, pickupDate);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && rs.getInt(1) == 0;
            }
        }
    }

    /**
     * Atomically validates vehicle availability, recalculates total rental price on the server,
     * inserts the booking row, and records the demonstration payment inside a single SQL transaction.
     */
    public Booking createBookingTransactional(int userId, int vehicleId, Date pickupDate,
                                              Date returnDate, String pickupLocation,
                                              String paymentMethod)
            throws SQLException, BookingConflictException {
        Connection conn = null;
        try {
            conn = DBConnection.getConnection();
            conn.setAutoCommit(false); // Begin transaction

            // 1. Lock vehicle row to serialize concurrent booking attempts
            BigDecimal pricePerDay;
            String availabilityStatus;
            String lockSql = "SELECT price_per_day, availability_status FROM vehicles WHERE vehicle_id = ? FOR UPDATE";
            try (PreparedStatement ps = conn.prepareStatement(lockSql)) {
                ps.setInt(1, vehicleId);
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new BookingConflictException("Selected vehicle does not exist.");
                    }
                    pricePerDay = rs.getBigDecimal("price_per_day");
                    availabilityStatus = rs.getString("availability_status");
                }
            }

            if (!"AVAILABLE".equalsIgnoreCase(availabilityStatus)) {
                throw new BookingConflictException("This vehicle is currently unavailable for new rentals.");
            }

            // 2. Check for overlapping PENDING or CONFIRMED bookings inside the transaction
            String overlapSql = "SELECT COUNT(*) FROM bookings " +
                    "WHERE vehicle_id = ? " +
                    "  AND booking_status IN ('PENDING', 'CONFIRMED') " +
                    "  AND pickup_date < ? " +
                    "  AND return_date > ?";
            try (PreparedStatement ps = conn.prepareStatement(overlapSql)) {
                ps.setInt(1, vehicleId);
                ps.setDate(2, returnDate);
                ps.setDate(3, pickupDate);
                try (ResultSet rs = ps.executeQuery()) {
                    if (rs.next() && rs.getInt(1) > 0) {
                        throw new BookingConflictException(
                                "This vehicle is already booked for overlapping dates. Please choose another date range."
                        );
                    }
                }
            }

            // 3. Recompute total amount exclusively on the server
            long days = ChronoUnit.DAYS.between(pickupDate.toLocalDate(), returnDate.toLocalDate());
            if (days < 1) {
                throw new BookingConflictException("Return date must be at least 1 day after pickup date.");
            }
            BigDecimal totalAmount = pricePerDay.multiply(BigDecimal.valueOf(days));

            // 4. Insert booking record
            int bookingId;
            String insertBooking = "INSERT INTO bookings " +
                    "(user_id, vehicle_id, pickup_date, return_date, pickup_location, total_amount, booking_status) " +
                    "VALUES (?, ?, ?, ?, ?, ?, 'PENDING')";
            try (PreparedStatement ps = conn.prepareStatement(insertBooking, Statement.RETURN_GENERATED_KEYS)) {
                ps.setInt(1, userId);
                ps.setInt(2, vehicleId);
                ps.setDate(3, pickupDate);
                ps.setDate(4, returnDate);
                ps.setString(5, pickupLocation);
                ps.setBigDecimal(6, totalAmount);
                ps.executeUpdate();
                try (ResultSet keys = ps.getGeneratedKeys()) {
                    if (!keys.next()) {
                        throw new SQLException("Failed to retrieve generated booking ID.");
                    }
                    bookingId = keys.getInt(1);
                }
            }

            // 5. Insert demonstration payment record
            String initialPaymentStatus = "Demo Online Payment".equalsIgnoreCase(paymentMethod) ? "PAID" : "PENDING";
            String insertPayment = "INSERT INTO payments (booking_id, amount, payment_method, payment_status) " +
                    "VALUES (?, ?, ?, ?)";
            try (PreparedStatement ps = conn.prepareStatement(insertPayment)) {
                ps.setInt(1, bookingId);
                ps.setBigDecimal(2, totalAmount);
                ps.setString(3, paymentMethod);
                ps.setString(4, initialPaymentStatus);
                ps.executeUpdate();
            }

            conn.commit(); // Commit atomic transaction

            Booking result = new Booking();
            result.setBookingId(bookingId);
            result.setUserId(userId);
            result.setVehicleId(vehicleId);
            result.setPickupDate(pickupDate);
            result.setReturnDate(returnDate);
            result.setPickupLocation(pickupLocation);
            result.setTotalAmount(totalAmount);
            result.setBookingStatus("PENDING");
            result.setPaymentMethod(paymentMethod);
            result.setPaymentStatus(initialPaymentStatus);
            return result;

        } catch (SQLException | BookingConflictException e) {
            if (conn != null) {
                try {
                    conn.rollback();
                } catch (SQLException ignored) {
                }
            }
            throw e;
        } finally {
            if (conn != null) {
                try {
                    conn.setAutoCommit(true);
                    conn.close();
                } catch (SQLException ignored) {
                }
            }
        }
    }

    /** Returns bookings for a specific customer (used in My Bookings). */
    public List<Booking> findByUserId(int userId) throws SQLException {
        String sql = "SELECT b.*, v.vehicle_name, v.brand, v.image_url, " +
                "u.full_name AS customer_name, u.email AS customer_email, " +
                "p.payment_method, p.payment_status " +
                "FROM bookings b " +
                "JOIN vehicles v ON b.vehicle_id = v.vehicle_id " +
                "JOIN users u ON b.user_id = u.user_id " +
                "LEFT JOIN payments p ON b.booking_id = p.booking_id " +
                "WHERE b.user_id = ? " +
                "ORDER BY b.booking_date DESC";
        List<Booking> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapBooking(rs));
                }
            }
        }
        return list;
    }

    /** Returns all bookings with customer, vehicle, and payment details (Admin Dashboard). */
    public List<Booking> findAllBookings() throws SQLException {
        String sql = "SELECT b.*, v.vehicle_name, v.brand, v.image_url, " +
                "u.full_name AS customer_name, u.email AS customer_email, " +
                "p.payment_method, p.payment_status " +
                "FROM bookings b " +
                "JOIN vehicles v ON b.vehicle_id = v.vehicle_id " +
                "JOIN users u ON b.user_id = u.user_id " +
                "LEFT JOIN payments p ON b.booking_id = p.booking_id " +
                "ORDER BY b.booking_date DESC";
        List<Booking> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                list.add(mapBooking(rs));
            }
        }
        return list;
    }

    /**
     * Cancels a customer booking only if it belongs to the requesting user
     * and is currently PENDING or CONFIRMED.
     */
    public boolean cancelCustomerBooking(int bookingId, int userId) throws SQLException {
        String sql = "UPDATE bookings SET booking_status = 'CANCELLED' " +
                "WHERE booking_id = ? AND user_id = ? AND booking_status IN ('PENDING', 'CONFIRMED')";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, bookingId);
            ps.setInt(2, userId);
            return ps.executeUpdate() > 0;
        }
    }

    /** Admin updates booking status (with overlap re-check when confirming). */
    public boolean updateBookingStatus(int bookingId, String newStatus) throws SQLException, BookingConflictException {
        if ("CONFIRMED".equals(newStatus)) {
            String checkSql = "SELECT b1.vehicle_id, b1.pickup_date, b1.return_date " +
                    "FROM bookings b1 WHERE b1.booking_id = ?";
            try (Connection conn = DBConnection.getConnection()) {
                conn.setAutoCommit(false);
                try {
                    int vehicleId;
                    Date pickupDate;
                    Date returnDate;
                    try (PreparedStatement ps = conn.prepareStatement(checkSql)) {
                        ps.setInt(1, bookingId);
                        try (ResultSet rs = ps.executeQuery()) {
                            if (!rs.next()) {
                                conn.rollback();
                                return false;
                            }
                            vehicleId = rs.getInt("vehicle_id");
                            pickupDate = rs.getDate("pickup_date");
                            returnDate = rs.getDate("return_date");
                        }
                    }

                    String overlapSql = "SELECT COUNT(*) FROM bookings " +
                            "WHERE vehicle_id = ? AND booking_id <> ? " +
                            "  AND booking_status = 'CONFIRMED' " +
                            "  AND pickup_date < ? AND return_date > ?";
                    try (PreparedStatement ps = conn.prepareStatement(overlapSql)) {
                        ps.setInt(1, vehicleId);
                        ps.setInt(2, bookingId);
                        ps.setDate(3, returnDate);
                        ps.setDate(4, pickupDate);
                        try (ResultSet rs = ps.executeQuery()) {
                            if (rs.next() && rs.getInt(1) > 0) {
                                conn.rollback();
                                throw new BookingConflictException("Another confirmed booking overlaps these dates.");
                            }
                        }
                    }

                    try (PreparedStatement ps = conn.prepareStatement(
                            "UPDATE bookings SET booking_status = 'CONFIRMED' WHERE booking_id = ?")) {
                        ps.setInt(1, bookingId);
                        boolean updated = ps.executeUpdate() > 0;
                        conn.commit();
                        return updated;
                    }
                } catch (SQLException e) {
                    conn.rollback();
                    throw e;
                } finally {
                    conn.setAutoCommit(true);
                }
            }
        }

        String sql = "UPDATE bookings SET booking_status = ? WHERE booking_id = ?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, newStatus);
            ps.setInt(2, bookingId);
            return ps.executeUpdate() > 0;
        }
    }

    /** Returns aggregate booking counts and confirmed revenue for the Admin Dashboard. */
    public Map<String, Object> getDashboardStats() throws SQLException {
        Map<String, Object> stats = new HashMap<>();
        String sql = "SELECT " +
                "  COUNT(*) AS total_bookings, " +
                "  SUM(CASE WHEN booking_status = 'PENDING' THEN 1 ELSE 0 END) AS pending_bookings, " +
                "  SUM(CASE WHEN booking_status = 'CONFIRMED' THEN 1 ELSE 0 END) AS confirmed_bookings, " +
                "  COALESCE(SUM(CASE WHEN booking_status IN ('CONFIRMED', 'COMPLETED') THEN total_amount ELSE 0 END), 0) AS total_revenue " +
                "FROM bookings";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            if (rs.next()) {
                stats.put("totalBookings", rs.getInt("total_bookings"));
                stats.put("pendingBookings", rs.getInt("pending_bookings"));
                stats.put("confirmedBookings", rs.getInt("confirmed_bookings"));
                stats.put("totalRevenue", rs.getBigDecimal("total_revenue"));
            }
        }
        return stats;
    }

    private Booking mapBooking(ResultSet rs) throws SQLException {
        Booking b = new Booking();
        b.setBookingId(rs.getInt("booking_id"));
        b.setUserId(rs.getInt("user_id"));
        b.setVehicleId(rs.getInt("vehicle_id"));
        b.setPickupDate(rs.getDate("pickup_date"));
        b.setReturnDate(rs.getDate("return_date"));
        b.setPickupLocation(rs.getString("pickup_location"));
        b.setTotalAmount(rs.getBigDecimal("total_amount"));
        b.setBookingStatus(rs.getString("booking_status"));
        b.setBookingDate(rs.getTimestamp("booking_date"));
        b.setVehicleName(rs.getString("vehicle_name"));
        b.setBrand(rs.getString("brand"));
        b.setImageUrl(rs.getString("image_url"));
        b.setCustomerName(rs.getString("customer_name"));
        b.setCustomerEmail(rs.getString("customer_email"));
        b.setPaymentMethod(rs.getString("payment_method"));
        b.setPaymentStatus(rs.getString("payment_status"));
        return b;
    }
}
