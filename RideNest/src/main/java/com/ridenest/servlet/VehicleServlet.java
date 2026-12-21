package com.ridenest.servlet;

import com.ridenest.dao.BookingDAO;
import com.ridenest.dao.VehicleDAO;
import com.ridenest.model.Vehicle;
import com.ridenest.util.JsonUtil;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.math.BigDecimal;
import java.sql.Date;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Public catalog API for vehicles:
 *   GET /api/vehicles              -> list with search, category, fuel, transmission, maxPrice, sort, pickupDate, returnDate
 *   GET /api/vehicles/{id}         -> single vehicle details
 *   GET /api/vehicles/{id}?pickupDate=YYYY-MM-DD&returnDate=YYYY-MM-DD -> includes dateAvailable boolean
 */
public class VehicleServlet extends HttpServlet {
    private final VehicleDAO vehicleDAO = new VehicleDAO();
    private final BookingDAO bookingDAO = new BookingDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        try {
            String pathInfo = req.getPathInfo();

            if (pathInfo != null && pathInfo.length() > 1) {
                int vehicleId;
                try {
                    vehicleId = Integer.parseInt(pathInfo.substring(1).replaceAll("/$", ""));
                } catch (NumberFormatException e) {
                    JsonUtil.writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Invalid vehicle ID.");
                    return;
                }

                Vehicle vehicle = vehicleDAO.findById(vehicleId);
                if (vehicle == null) {
                    JsonUtil.writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Vehicle not found.");
                    return;
                }

                Map<String, Object> result = new HashMap<>();
                result.put("vehicle", vehicle);

                Date pickup = parseDate(req.getParameter("pickupDate"));
                Date drop = parseDate(req.getParameter("returnDate"));
                if (pickup != null && drop != null && drop.after(pickup)) {
                    boolean free = "AVAILABLE".equalsIgnoreCase(vehicle.getAvailabilityStatus())
                            && bookingDAO.isVehicleAvailable(vehicleId, pickup, drop);
                    result.put("dateAvailable", free);
                }
                JsonUtil.writeSuccess(resp, "Vehicle loaded.", result);
                return;
            }

            String search = req.getParameter("search");
            String category = req.getParameter("category");
            String fuelType = req.getParameter("fuelType");
            String transmission = req.getParameter("transmission");
            String sort = req.getParameter("sort");
            BigDecimal maxPrice = parseDecimal(req.getParameter("maxPrice"));
            Date pickup = parseDate(req.getParameter("pickupDate"));
            Date drop = parseDate(req.getParameter("returnDate"));

            List<Vehicle> vehicles = vehicleDAO.findVehicles(
                    search, category, fuelType, transmission, maxPrice, sort, pickup, drop
            );
            JsonUtil.writeSuccess(resp, "Vehicles loaded.", vehicles);
        } catch (SQLException e) {
            JsonUtil.writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR,
                    "Database error while fetching vehicles.");
        }
    }

    private BigDecimal parseDecimal(String val) {
        if (val == null || val.isBlank()) return null;
        try {
            return new BigDecimal(val.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private Date parseDate(String val) {
        if (val == null || val.isBlank()) return null;
        try {
            return Date.valueOf(val.trim());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
