package com.ridenest.util;

import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

/**
 * Manages JDBC database connections to MySQL (`vehicle_rental_db`).
 *
 * Configuration priority (highest to lowest):
 * 1. Environment variables: RIDENEST_DB_URL, RIDENEST_DB_USER, RIDENEST_DB_PASSWORD
 * 2. Classpath resource: /db.properties (copied from db.properties.example)
 * 3. Safe local development defaults for VS Code + local MySQL
 */
public final class DBConnection {
    private static final String DEFAULT_URL =
            "jdbc:mysql://localhost:3306/vehicle_rental_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC";
    private static final String DEFAULT_USER = "root";
    private static final String DEFAULT_PASSWORD = "";

    private static final String URL;
    private static final String USER;
    private static final String PASSWORD;

    static {
        Properties props = new Properties();
        try (InputStream is = DBConnection.class.getClassLoader().getResourceAsStream("db.properties")) {
            if (is != null) {
                props.load(is);
            }
        } catch (IOException e) {
            System.err.println("RideNest warning: could not read db.properties - " + e.getMessage());
        }

        URL = resolveSetting("RIDENEST_DB_URL", props.getProperty("db.url"), DEFAULT_URL);
        USER = resolveSetting("RIDENEST_DB_USER", props.getProperty("db.user"), DEFAULT_USER);
        PASSWORD = resolveSetting("RIDENEST_DB_PASSWORD", props.getProperty("db.password"), DEFAULT_PASSWORD);

        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
        } catch (ClassNotFoundException e) {
            throw new ExceptionInInitializerError("MySQL JDBC Driver not found on classpath: " + e.getMessage());
        }
    }

    private DBConnection() {
        // Utility class - prevent instantiation
    }

    private static String resolveSetting(String envKey, String propValue, String fallback) {
        String envVal = System.getenv(envKey);
        if (envVal != null && !envVal.isBlank()) {
            return envVal.trim();
        }
        if (propValue != null && !propValue.isBlank()) {
            return propValue.trim();
        }
        return fallback;
    }

    /**
     * Opens and returns a new JDBC Connection to MySQL.
     * Callers MUST close the connection using try-with-resources.
     */
    public static Connection getConnection() throws SQLException {
        return DriverManager.getConnection(URL, USER, PASSWORD);
    }
}
