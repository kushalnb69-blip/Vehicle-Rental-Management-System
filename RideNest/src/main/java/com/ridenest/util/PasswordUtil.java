package com.ridenest.util;

import org.mindrot.jbcrypt.BCrypt;

/**
 * Utility class for secure BCrypt password hashing and verification.
 * Plain-text passwords are never stored in MySQL.
 */
public final class PasswordUtil {
    private static final int WORK_FACTOR = 12;

    private PasswordUtil() {
    }

    /** Hashes a plain-text password using BCrypt with a random per-password salt. */
    public static String hashPassword(String plainPassword) {
        if (plainPassword == null || plainPassword.isEmpty()) {
            throw new IllegalArgumentException("Password cannot be empty.");
        }
        return BCrypt.hashpw(plainPassword, BCrypt.gensalt(WORK_FACTOR));
    }

    /** Verifies a plain-text password against a stored BCrypt hash. */
    public static boolean verifyPassword(String plainPassword, String storedHash) {
        if (plainPassword == null || storedHash == null || !storedHash.startsWith("$2")) {
            return false;
        }
        try {
            return BCrypt.checkpw(plainPassword, storedHash);
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    /**
     * Helper CLI entry point so students can generate a fresh BCrypt hash
     * for their admin password inside VS Code:
     *   mvn exec:java -Dexec.mainClass="com.ridenest.util.PasswordUtil" -Dexec.args="YourChosenPassword"
     */
    public static void main(String[] args) {
        if (args.length == 0 || args[0].isBlank()) {
            System.out.println("Usage: java com.ridenest.util.PasswordUtil <password-to-hash>");
            return;
        }
        System.out.println("BCrypt hash: " + hashPassword(args[0]));
    }
}
