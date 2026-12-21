package com.ridenest.model;

import java.sql.Timestamp;

/**
 * Represents a registered RideNest customer stored in the `users` table.
 */
public class User extends Person {
    private String fullName;
    private String email;
    private String phone;
    private Timestamp createdAt;

    public User() {
        super();
    }

    public User(int userId, String fullName, String email, String phone, String passwordHash, Timestamp createdAt) {
        super(userId, passwordHash);
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.createdAt = createdAt;
    }

    public int getUserId() {
        return getId();
    }

    public void setUserId(int userId) {
        setId(userId);
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public Timestamp getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Timestamp createdAt) {
        this.createdAt = createdAt;
    }

    @Override
    public String getRole() {
        return "CUSTOMER";
    }
}
