package com.ridenest.util;

/**
 * Custom checked exception thrown when a requested booking overlaps
 * with an existing PENDING or CONFIRMED reservation for the same vehicle.
 */
public class BookingConflictException extends Exception {
    public BookingConflictException(String message) {
        super(message);
    }
}
