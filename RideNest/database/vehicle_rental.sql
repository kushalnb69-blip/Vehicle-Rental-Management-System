-- =====================================================================
-- RideNest - Vehicle Rental Management System
-- MySQL Database Schema & Sample Seed Data
-- Compatible with MySQL 8.0+
-- =====================================================================

CREATE DATABASE IF NOT EXISTS vehicle_rental_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE vehicle_rental_db;

-- Drop existing tables in dependency-safe order when re-initializing
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS vehicles;
DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS users;

-- ---------------------------------------------------------------------
-- 1. USERS TABLE (Registered Customers)
-- ---------------------------------------------------------------------
CREATE TABLE users (
    user_id     INT AUTO_INCREMENT PRIMARY KEY,
    full_name   VARCHAR(100) NOT NULL,
    email       VARCHAR(150) NOT NULL UNIQUE,
    phone       VARCHAR(20)  NOT NULL,
    password    VARCHAR(255) NOT NULL, -- Stored strictly as BCrypt hash
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_users_email (email)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. ADMINS TABLE (Dashboard Administrators)
-- ---------------------------------------------------------------------
CREATE TABLE admins (
    admin_id    INT AUTO_INCREMENT PRIMARY KEY,
    username    VARCHAR(100) NOT NULL UNIQUE,
    password    VARCHAR(255) NOT NULL  -- Stored strictly as BCrypt hash
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. VEHICLES TABLE (Cars, SUVs, Bikes & Scooters)
-- ---------------------------------------------------------------------
CREATE TABLE vehicles (
    vehicle_id          INT AUTO_INCREMENT PRIMARY KEY,
    vehicle_name        VARCHAR(120) NOT NULL,
    brand               VARCHAR(80)  NOT NULL,
    category            VARCHAR(40)  NOT NULL, -- SUV, Hatchback, Scooter, Cruiser Bike, Sports Bike, Sedan
    description         TEXT         NOT NULL,
    price_per_day       DECIMAL(10, 2) NOT NULL CHECK (price_per_day > 0),
    fuel_type           VARCHAR(30)  NOT NULL, -- Petrol, Diesel, Electric, CNG
    transmission        VARCHAR(30)  NOT NULL, -- Manual, Automatic
    seating_capacity    INT          NOT NULL CHECK (seating_capacity >= 1),
    image_url           VARCHAR(255) NOT NULL,
    availability_status VARCHAR(30)  NOT NULL DEFAULT 'AVAILABLE', -- AVAILABLE, MAINTENANCE, UNAVAILABLE
    INDEX idx_vehicles_category (category),
    INDEX idx_vehicles_status (availability_status)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. BOOKINGS TABLE (Customer Reservations)
-- ---------------------------------------------------------------------
CREATE TABLE bookings (
    booking_id      INT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT            NOT NULL,
    vehicle_id      INT            NOT NULL,
    pickup_date     DATE           NOT NULL,
    return_date     DATE           NOT NULL,
    pickup_location VARCHAR(150)   NOT NULL,
    total_amount    DECIMAL(10, 2) NOT NULL CHECK (total_amount > 0),
    booking_status  VARCHAR(25)    NOT NULL DEFAULT 'PENDING', -- PENDING, CONFIRMED, REJECTED, CANCELLED, COMPLETED
    booking_date    TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_bookings_user    FOREIGN KEY (user_id)    REFERENCES users(user_id)       ON DELETE CASCADE,
    CONSTRAINT fk_bookings_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE RESTRICT,
    CONSTRAINT chk_booking_dates   CHECK (return_date > pickup_date),
    INDEX idx_bookings_vehicle_dates (vehicle_id, pickup_date, return_date),
    INDEX idx_bookings_user (user_id),
    INDEX idx_bookings_status (booking_status)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. PAYMENTS TABLE (Demo Payment Records)
-- ---------------------------------------------------------------------
CREATE TABLE payments (
    payment_id      INT AUTO_INCREMENT PRIMARY KEY,
    booking_id      INT            NOT NULL UNIQUE,
    amount          DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    payment_method  VARCHAR(40)    NOT NULL, -- Cash, Pay on Pickup, Demo Online Payment
    payment_status  VARCHAR(25)    NOT NULL DEFAULT 'PENDING', -- PENDING, PAID, REFUNDED, FAILED
    payment_date    TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_booking FOREIGN KEY (booking_id) REFERENCES bookings(booking_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. REVIEWS TABLE (Verified Customer Ratings & Feedback)
-- ---------------------------------------------------------------------
CREATE TABLE reviews (
    review_id   INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT  NOT NULL,
    vehicle_id  INT  NOT NULL,
    rating      INT  NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review_text TEXT NOT NULL,
    created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reviews_user    FOREIGN KEY (user_id)    REFERENCES users(user_id)       ON DELETE CASCADE,
    CONSTRAINT fk_reviews_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================================
-- SAMPLE SEED DATA
-- =====================================================================

-- NOTE: Generate a fresh BCrypt hash anytime by running:
--   com.ridenest.util.PasswordUtil (main method) with your desired password.
-- The placeholder admin row can be updated via:
--   UPDATE admins SET password = '<YOUR_BCRYPT_HASH>' WHERE username = 'admin@ridenest.in';
-- (For local college demo setup, see README.md Step 5 to create/set admin credentials securely.)
INSERT INTO admins (username, password) VALUES
('admin@ridenest.in', '$2a$12$eImiTXuWVxfM37uY4JANjQ==placeholderUpdateUsingPasswordUtil');

-- Sample Vehicles (matches local assets in src/main/webapp/images/)
INSERT INTO vehicles (
    vehicle_name, brand, category, description,
    price_per_day, fuel_type, transmission, seating_capacity,
    image_url, availability_status
) VALUES
(
    'Hyundai Creta SX', 'Hyundai', 'SUV',
    'Refined mid-size SUV built for highway comfort and family road trips. Includes panoramic sunroof, rear AC vents, cruise control, dual airbags, and spacious boot luggage room.',
    3200.00, 'Petrol', 'Automatic', 5,
    'images/creta.jpg', 'AVAILABLE'
),
(
    'Maruti Swift ZXi', 'Maruti Suzuki', 'Hatchback',
    'Agile, fuel-efficient city hatchback ideal for daily commutes, campus errands, and weekend getaways. Features keyless entry, smart infotainment, and effortless parking.',
    1600.00, 'Petrol', 'Manual', 5,
    'images/swift.jpg', 'AVAILABLE'
),
(
    'Tata Nexon XZ+', 'Tata Motors', 'SUV',
    '5-star safety-rated compact SUV engineered with strong ground clearance, connected drive modes, automatic climate control, and crisp city-to-highway versatility.',
    2650.00, 'Diesel', 'Automatic', 5,
    'images/nexon.jpg', 'AVAILABLE'
),
(
    'Mahindra Thar LX 4x4', 'Mahindra', 'SUV',
    'Rugged four-wheel-drive adventure SUV with high ground clearance, hill-descent control, and weather-resistant cabin made for ghat roads and coastal trail escapes.',
    4200.00, 'Diesel', 'Manual', 4,
    'images/thar.jpg', 'AVAILABLE'
),
(
    'Royal Enfield Classic 350', 'Royal Enfield', 'Cruiser Bike',
    'Iconic 350cc cruiser motorcycle delivering smooth low-end torque, dual-channel ABS, upright touring posture, and timeless steel styling for scenic long rides.',
    1150.00, 'Petrol', 'Manual', 2,
    'images/classic350.jpg', 'AVAILABLE'
),
(
    'Honda Activa 6G', 'Honda', 'Scooter',
    'Reliable and economical automatic scooter built for quick city hops and student commuting. Lightweight handling, generous under-seat storage, and silent start.',
    550.00, 'Petrol', 'Automatic', 2,
    'images/activa.svg', 'AVAILABLE'
),
(
    'KTM Duke 200', 'KTM', 'Sports Bike',
    'Sharp naked streetfighter with liquid-cooled 200cc performance, trellis frame agility, dual-channel ABS, and digital instrumentation for spirited urban riding.',
    1350.00, 'Petrol', 'Manual', 2,
    'images/duke200.svg', 'AVAILABLE'
);
