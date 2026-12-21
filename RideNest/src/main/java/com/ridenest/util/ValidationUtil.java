package com.ridenest.util;

import java.util.Set;
import java.util.regex.Pattern;

/**
 * Centralized server-side input validation helpers.
 * Mirrors frontend validation so untrusted HTTP requests cannot bypass checks.
 */
public final class ValidationUtil {
    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");
    private static final Pattern PHONE_PATTERN =
            Pattern.compile("^[0-9+\\-\\s]{8,20}$");

    public static final Set<String> VALID_PAYMENT_METHODS = Set.of(
            "Cash", "Pay on Pickup", "Demo Online Payment"
    );

    public static final Set<String> VALID_BOOKING_STATUSES = Set.of(
            "PENDING", "CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED"
    );

    public static final Set<String> VALID_PAYMENT_STATUSES = Set.of(
            "PENDING", "PAID", "REFUNDED", "FAILED"
    );

    public static final Set<String> VALID_AVAILABILITY_STATUSES = Set.of(
            "AVAILABLE", "MAINTENANCE", "UNAVAILABLE"
    );

    private ValidationUtil() {
    }

    public static boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }

    public static boolean isValidEmail(String email) {
        return email != null && EMAIL_PATTERN.matcher(email.trim()).matches();
    }

    public static boolean isValidPhone(String phone) {
        return phone != null && PHONE_PATTERN.matcher(phone.trim()).matches();
    }

    public static boolean isValidPassword(String password) {
        return password != null && password.length() >= 8 && password.length() <= 100;
    }

    public static boolean isSafeImageUrl(String url) {
        if (isBlank(url)) {
            return false;
        }
        String trimmed = url.trim().toLowerCase();
        // Allow relative project paths (e.g. images/creta.jpg) or https/http URLs only
        if (trimmed.startsWith("javascript:") || trimmed.startsWith("data:") || trimmed.startsWith("vbscript:")) {
            return false;
        }
        return !trimmed.contains("..") && (trimmed.startsWith("images/") || trimmed.startsWith("https://") || trimmed.startsWith("http://"));
    }

    public static String clean(String value) {
        return value == null ? "" : value.trim();
    }
}
