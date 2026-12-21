package com.ridenest.model;

/**
 * Represents an administrator account stored in the `admins` table.
 */
public class Admin extends Person {
    private String username;

    public Admin() {
        super();
    }

    public Admin(int adminId, String username, String passwordHash) {
        super(adminId, passwordHash);
        this.username = username;
    }

    public int getAdminId() {
        return getId();
    }

    public void setAdminId(int adminId) {
        setId(adminId);
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    @Override
    public String getRole() {
        return "ADMIN";
    }
}
