package com.ridenest.model;

/**
 * Abstract base class representing a system account holder.
 * Extended by User (customer) and Admin (dashboard administrator)
 * to demonstrate inheritance and encapsulation cleanly.
 */
public abstract class Person implements Identifiable {
    private int id;
    private String passwordHash;

    protected Person() {
    }

    protected Person(int id, String passwordHash) {
        this.id = id;
        this.passwordHash = passwordHash;
    }

    @Override
    public int getId() {
        return id;
    }

    public void setId(int id) {
        this.id = id;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    /** Returns the role identifier used during session authorization checks. */
    public abstract String getRole();
}
