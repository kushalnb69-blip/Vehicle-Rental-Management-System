package com.ridenest.dao;

import com.ridenest.model.Vehicle;
import com.ridenest.util.DBConnection;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.Date;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * Data Access Object for the `vehicles` table.
 * Supports multi-criteria search, filtering, sorting, CRUD, and date-based availability.
 */
public class VehicleDAO {

    /**
     * Dynamically queries vehicles using parameterized filters.
     * Sort order is mapped strictly via a switch allowlist (never concatenated from raw input).
     */
    public List<Vehicle> findVehicles(String search, String category, String fuelType,
                                      String transmission, BigDecimal maxPrice,
                                      String sort, Date pickupDate, Date returnDate) throws SQLException {
        StringBuilder sql = new StringBuilder(
                "SELECT v.* FROM vehicles v WHERE 1=1 "
        );
        List<Object> params = new ArrayList<>();

        if (search != null && !search.isBlank()) {
            sql.append(" AND (LOWER(v.vehicle_name) LIKE ? OR LOWER(v.brand) LIKE ?) ");
            String pattern = "%" + search.trim().toLowerCase() + "%";
            params.add(pattern);
            params.add(pattern);
        }
        if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
            sql.append(" AND LOWER(v.category) = ? ");
            params.add(category.trim().toLowerCase());
        }
        if (fuelType != null && !fuelType.isBlank() && !"ALL".equalsIgnoreCase(fuelType)) {
            sql.append(" AND LOWER(v.fuel_type) = ? ");
            params.add(fuelType.trim().toLowerCase());
        }
        if (transmission != null && !transmission.isBlank() && !"ALL".equalsIgnoreCase(transmission)) {
            sql.append(" AND LOWER(v.transmission) = ? ");
            params.add(transmission.trim().toLowerCase());
        }
        if (maxPrice != null && maxPrice.compareTo(BigDecimal.ZERO) > 0) {
            sql.append(" AND v.price_per_day <= ? ");
            params.add(maxPrice);
        }

        // Date-based availability check: exclude vehicles with overlapping PENDING/CONFIRMED bookings
        if (pickupDate != null && returnDate != null && returnDate.after(pickupDate)) {
            sql.append(" AND v.availability_status = 'AVAILABLE' ")
               .append(" AND NOT EXISTS ( ")
               .append("   SELECT 1 FROM bookings b ")
               .append("   WHERE b.vehicle_id = v.vehicle_id ")
               .append("     AND b.booking_status IN ('PENDING', 'CONFIRMED') ")
               .append("     AND b.pickup_date < ? ")
               .append("     AND b.return_date > ? ")
               .append(" ) ");
            params.add(returnDate);
            params.add(pickupDate);
        }

        String orderBy = switch (sort == null ? "" : sort.toLowerCase()) {
            case "price_asc" -> " ORDER BY v.price_per_day ASC ";
            case "price_desc" -> " ORDER BY v.price_per_day DESC ";
            case "name_asc" -> " ORDER BY v.vehicle_name ASC ";
            default -> " ORDER BY v.vehicle_id ASC ";
        };
        sql.append(orderBy);

        List<Vehicle> list = new ArrayList<>();
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapVehicle(rs));
                }
            }
        }
        return list;
    }

    public Vehicle findById(int vehicleId) throws SQLException {
        String sql = "SELECT * FROM vehicles WHERE vehicle_id = ?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, vehicleId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapVehicle(rs);
                }
            }
        }
        return null;
    }

    public int addVehicle(Vehicle v) throws SQLException {
        String sql = "INSERT INTO vehicles (vehicle_name, brand, category, description, price_per_day, " +
                "fuel_type, transmission, seating_capacity, image_url, availability_status) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setString(1, v.getVehicleName());
            ps.setString(2, v.getBrand());
            ps.setString(3, v.getCategory());
            ps.setString(4, v.getDescription());
            ps.setBigDecimal(5, v.getPricePerDay());
            ps.setString(6, v.getFuelType());
            ps.setString(7, v.getTransmission());
            ps.setInt(8, v.getSeatingCapacity());
            ps.setString(9, v.getImageUrl());
            ps.setString(10, v.getAvailabilityStatus());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                if (keys.next()) {
                    return keys.getInt(1);
                }
            }
        }
        return -1;
    }

    public boolean updateVehicle(Vehicle v) throws SQLException {
        String sql = "UPDATE vehicles SET vehicle_name=?, brand=?, category=?, description=?, " +
                "price_per_day=?, fuel_type=?, transmission=?, seating_capacity=?, image_url=?, " +
                "availability_status=? WHERE vehicle_id=?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, v.getVehicleName());
            ps.setString(2, v.getBrand());
            ps.setString(3, v.getCategory());
            ps.setString(4, v.getDescription());
            ps.setBigDecimal(5, v.getPricePerDay());
            ps.setString(6, v.getFuelType());
            ps.setString(7, v.getTransmission());
            ps.setInt(8, v.getSeatingCapacity());
            ps.setString(9, v.getImageUrl());
            ps.setString(10, v.getAvailabilityStatus());
            ps.setInt(11, v.getVehicleId());
            return ps.executeUpdate() > 0;
        }
    }

    public boolean deleteVehicle(int vehicleId) throws SQLException {
        String sql = "DELETE FROM vehicles WHERE vehicle_id = ?";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, vehicleId);
            return ps.executeUpdate() > 0;
        }
    }

    public int countVehicles() throws SQLException {
        String sql = "SELECT COUNT(*) FROM vehicles";
        try (Connection conn = DBConnection.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }

    private Vehicle mapVehicle(ResultSet rs) throws SQLException {
        return new Vehicle(
                rs.getInt("vehicle_id"),
                rs.getString("vehicle_name"),
                rs.getString("brand"),
                rs.getString("category"),
                rs.getString("description"),
                rs.getBigDecimal("price_per_day"),
                rs.getString("fuel_type"),
                rs.getString("transmission"),
                rs.getInt("seating_capacity"),
                rs.getString("image_url"),
                rs.getString("availability_status")
        );
    }
}
