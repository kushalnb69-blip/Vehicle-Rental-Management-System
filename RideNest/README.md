# RideNest — Vehicle Rental Management System

An engineering college mini-project demonstrating **Web Technology** (HTML5, CSS3, Vanilla JavaScript, Fetch API) and **Java Programming** (Core Java 17, OOP, Jakarta Servlets 6.0, JDBC, MySQL, Apache Tomcat 10.1).

---

## Project Structure

```text
RideNest/
├── pom.xml
├── database/
│   └── vehicle_rental.sql
├── src/
│   └── main/
│       ├── resources/
│       │   └── db.properties.example
│       ├── java/com/ridenest/
│       │   ├── model/   (Identifiable, Person, User, Admin, Vehicle, Booking, Payment)
│       │   ├── dao/     (UserDAO, VehicleDAO, BookingDAO, PaymentDAO)
│       │   ├── servlet/ (RegisterServlet, LoginServlet, LogoutServlet, VehicleServlet,
│       │   │             BookingServlet, CancelBookingServlet, ProfileServlet,
│       │   │             AdminLoginServlet, AdminServlet)
│       │   └── util/    (DBConnection, PasswordUtil, ValidationUtil, JsonUtil,
│       │                 BookingConflictException, AuthFilter)
│       └── webapp/
│           ├── index.html, vehicles.html, vehicle-details.html
│           ├── login.html, register.html, booking.html, my-bookings.html, profile.html
│           ├── admin-login.html, admin-dashboard.html
│           ├── css/style.css
│           ├── js/ (main.js, auth.js, vehicles.js, booking.js)
│           ├── images/ (hero-suv.jpg, creta.jpg, swift.jpg, nexon.jpg, thar.jpg, classic350.jpg, activa.svg, duke200.svg)
│           └── WEB-INF/web.xml
└── README.md
```

---

## Step-by-Step Setup Guide (VS Code + Windows / macOS / Linux)

### 1. Install Required Software

1. **JDK 17** — Download Eclipse Temurin JDK 17 from Adoptium and verify:
   ```bash
   java -version
   javac -version
   ```
2. **Apache Maven** — Install Maven 3.9+ and verify:
   ```bash
   mvn -version
   ```
3. **MySQL Server 8.0+** — Install MySQL Community Server and start the MySQL service. Verify:
   ```bash
   mysql --version
   ```
4. **Apache Tomcat 10.1** — Download Tomcat 10.1.x (supports Jakarta Servlet 6.0 / `jakarta.servlet.*`). Extract it to a simple path (e.g., `C:\tomcat10` or `~/tomcat10`).
5. **VS Code Extensions** — Install:
   - *Extension Pack for Java* (Microsoft)
   - *Maven for Java* (Microsoft)
   - *Community Server Connectors* (optional, for starting Tomcat inside VS Code)

### 2. Create the MySQL Database

Open a terminal in the `RideNest/` directory and run:

```bash
mysql -u root -p < database/vehicle_rental.sql
```

Confirm the database and sample vehicles exist:

```sql
USE vehicle_rental_db;
SHOW TABLES;
SELECT vehicle_id, vehicle_name, price_per_day, availability_status FROM vehicles;
```

### 3. Configure Database Credentials

Copy the template properties file:

```bash
cp src/main/resources/db.properties.example src/main/resources/db.properties
```

Edit `src/main/resources/db.properties` with your MySQL username and password:

```properties
db.url=jdbc:mysql://localhost:3306/vehicle_rental_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
db.user=root
db.password=YOUR_LOCAL_MYSQL_PASSWORD
```

Alternatively, export environment variables: `RIDENEST_DB_URL`, `RIDENEST_DB_USER`, `RIDENEST_DB_PASSWORD`.

### 4. Set the Admin Password (BCrypt Hash)

Generate a BCrypt hash for your chosen admin password using `PasswordUtil`:

```bash
mvn compile
mvn exec:java -Dexec.mainClass="com.ridenest.util.PasswordUtil" -Dexec.args="YourStrongAdminPass"
```

Update the `admins` table with the printed `$2a$12$...` hash:

```sql
USE vehicle_rental_db;
UPDATE admins
SET password = '<PASTE_BCRYPT_HASH_HERE>'
WHERE username = 'admin@ridenest.in';
```

### 5. Build the WAR File with Maven

Inside `RideNest/`:

```bash
mvn clean package
```

This creates:

```text
target/RideNest.war
```

### 6. Deploy to Apache Tomcat 10.1

Copy `target/RideNest.war` into Tomcat's `webapps/` folder:

```bash
# macOS / Linux
cp target/RideNest.war ~/tomcat10/webapps/
~/tomcat10/bin/startup.sh

# Windows (PowerShell)
Copy-Item target\RideNest.war C:\tomcat10\webapps\
C:\tomcat10\bin\startup.bat
```

### 7. Open in Browser

Navigate to:

```text
http://localhost:8080/RideNest/
```

---

## Evaluation & Testing Checklist

- [x] Customer Registration (`register.html` → `RegisterServlet` → BCrypt hash in MySQL `users`)
- [x] Customer Login & Logout (`login.html` → `LoginServlet` / `LogoutServlet` → HttpOnly session + session rotation)
- [x] Public Vehicle Listing with Search, Category, Fuel, Transmission, Max Price, Sort & Date Availability (`vehicles.html` → `VehicleServlet`)
- [x] Vehicle Details view (`vehicle-details.html` → `GET /api/vehicles/{id}`)
- [x] Booking creation with JS estimate & server-side total recalculation (`booking.html` → `BookingServlet` → SQL transaction with `FOR UPDATE` row lock)
- [x] Overlap conflict prevention (blocks overlapping `PENDING` / `CONFIRMED` bookings)
- [x] Demo payment recording (`Cash`, `Pay on Pickup`, `Demo Online Payment`)
- [x] Customer Booking History & Cancellation (`my-bookings.html` → `CancelBookingServlet`)
- [x] Profile Editing & Password Update (`profile.html` → `ProfileServlet`)
- [x] Protected Admin Login (`admin-login.html` → `AdminLoginServlet` + `AuthFilter`)
- [x] Admin Dashboard Overview KPIs, Vehicle Add/Delete, Booking Approve/Reject, Customer Directory & Payment Status Updates (`admin-dashboard.html` → `AdminServlet`)
- [x] Parameterized SQL queries (`PreparedStatement`) across every DAO
- [x] OOP inheritance (`Person` → `User` & `Admin`), interface (`Identifiable`), custom exception (`BookingConflictException`), Collections (`List`, `ArrayList`, `Map`, `HashMap`)

---

## Note About Live Preview vs. Java Backend

Because the online AI Studio preview container runs Node.js without JDK/MySQL/Tomcat, the interactive web preview runs in browser storage so you can immediately explore every customer and admin workflow. The complete, authentic **Java 17 + Jakarta Servlet 6.0 + JDBC + MySQL + Maven** project lives inside the `RideNest/` folder and is ready to open directly in VS Code.
