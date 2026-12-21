package com.ridenest.model;

import java.math.BigDecimal;

/**
 * Represents a rentable vehicle (SUV, Hatchback, Scooter, Bike) stored in `vehicles`.
 */
public class Vehicle implements Identifiable {
    private int vehicleId;
    private String vehicleName;
    private String brand;
    private String category;
    private String description;
    private BigDecimal pricePerDay;
    private String fuelType;
    private String transmission;
    private int seatingCapacity;
    private String imageUrl;
    private String availabilityStatus;

    public Vehicle() {
    }

    public Vehicle(int vehicleId, String vehicleName, String brand, String category,
                   String description, BigDecimal pricePerDay, String fuelType,
                   String transmission, int seatingCapacity, String imageUrl,
                   String availabilityStatus) {
        this.vehicleId = vehicleId;
        this.vehicleName = vehicleName;
        this.brand = brand;
        this.category = category;
        this.description = description;
        this.pricePerDay = pricePerDay;
        this.fuelType = fuelType;
        this.transmission = transmission;
        this.seatingCapacity = seatingCapacity;
        this.imageUrl = imageUrl;
        this.availabilityStatus = availabilityStatus;
    }

    @Override
    public int getId() {
        return vehicleId;
    }

    public int getVehicleId() {
        return vehicleId;
    }

    public void setVehicleId(int vehicleId) {
        this.vehicleId = vehicleId;
    }

    public String getVehicleName() {
        return vehicleName;
    }

    public void setVehicleName(String vehicleName) {
        this.vehicleName = vehicleName;
    }

    public String getBrand() {
        return brand;
    }

    public void setBrand(String brand) {
        this.brand = brand;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getPricePerDay() {
        return pricePerDay;
    }

    public void setPricePerDay(BigDecimal pricePerDay) {
        this.pricePerDay = pricePerDay;
    }

    public String getFuelType() {
        return fuelType;
    }

    public void setFuelType(String fuelType) {
        this.fuelType = fuelType;
    }

    public String getTransmission() {
        return transmission;
    }

    public void setTransmission(String transmission) {
        this.transmission = transmission;
    }

    public int getSeatingCapacity() {
        return seatingCapacity;
    }

    public void setSeatingCapacity(int seatingCapacity) {
        this.seatingCapacity = seatingCapacity;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public String getAvailabilityStatus() {
        return availabilityStatus;
    }

    public void setAvailabilityStatus(String availabilityStatus) {
        this.availabilityStatus = availabilityStatus;
    }
}
