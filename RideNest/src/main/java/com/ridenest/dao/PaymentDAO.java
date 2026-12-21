package com.ridenest.dao;

import com.ridenest.model.Payment;
import com.ridenest.util.DBConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/**
 * Data Access Object for the `payments` table.
 */
public class PaymentDAO {

    public List<Payment> findAllPayments() throws SQLException {
        String sql = "SELECT p.*, u.full_name AS customer_name, v.vehicle_name " +
                "FROM payments p " +
                "JOIN bookings b ON p.booking_id = b.booking_id " +
                "JOIN users u ON b.user_id = u.user_id " +
                "JOIN vehicles v ON b.vehicle_id = v.vehicle_id " +
                "ORDER BY p.payment_date DESC";
        List<Payment> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Payment p = new Payment(
                        rs.getInt("payment_id"),
                        rs.getInt("booking_id"),
                        rs.getBigDecimal("amount"),
                        rs.getString("payment_method"),
                        rs.getString("payment_status"),
                        rs.getTimestamp("payment_date")
                );
                p.setCustomerName(rs.getString("customer_name"));
                p.setVehicleName(rs.getString("vehicle_name"));
                list.add(p);
            }
        }
        return list;
    }

    public boolean updatePaymentStatus(int paymentId, String status) throws SQLException {
        String sql = "UPDATE payments SET payment_status = ? WHERE payment_id = ?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, status);
            ps.setInt(2, paymentId);
            return ps.executeUpdate() > 0;
        }
    }
}
