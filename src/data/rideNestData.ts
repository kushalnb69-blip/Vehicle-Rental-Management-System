export type VehicleCategory =
  | 'SUV'
  | 'Hatchback'
  | 'Sedan'
  | 'Scooter'
  | 'Cruiser Bike'
  | 'Sports Bike';

export type AvailabilityStatus = 'AVAILABLE' | 'MAINTENANCE' | 'UNAVAILABLE';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';
export type PaymentMethod = 'Pay on Pickup' | 'Cash' | 'Demo Online Payment';
export type PaymentStatus = 'PENDING' | 'PAID' | 'REFUNDED' | 'FAILED';

export interface Vehicle {
  vehicleId: number;
  vehicleName: string;
  brand: string;
  category: VehicleCategory;
  description: string;
  pricePerDay: number;
  fuelType: 'Petrol' | 'Diesel' | 'Electric' | 'CNG';
  transmission: 'Manual' | 'Automatic';
  seatingCapacity: number;
  imageUrl: string;
  availabilityStatus: AvailabilityStatus;
}

export interface CustomerUser {
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  passwordHash: string;
  createdAt: string;
}

export interface BookingRecord {
  bookingId: number;
  userId: number;
  customerName: string;
  customerEmail: string;
  vehicleId: number;
  vehicleName: string;
  brand: string;
  pickupDate: string;
  returnDate: string;
  pickupLocation: string;
  totalAmount: number;
  bookingStatus: BookingStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  bookingDate: string;
}

export interface PaymentRecord {
  paymentId: number;
  bookingId: number;
  customerName: string;
  vehicleName: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentDate: string;
}

export const HERO_IMAGE = '/src/assets/images/hero_suv_highway_1797868934997.jpg';

export const VEHICLE_IMAGE_OPTIONS = [
  { label: 'Hyundai Creta (White SUV)', path: '/src/assets/images/vehicle_creta_1797868933086.jpg' },
  { label: 'Maruti Swift (Orange Hatchback)', path: '/src/assets/images/vehicle_swift_1797868936292.jpg' },
  { label: 'Tata Nexon (Slate SUV)', path: '/src/assets/images/vehicle_nexon_1797868936371.jpg' },
  { label: 'Mahindra Thar (Dark 4x4)', path: '/src/assets/images/vehicle_thar_1797868936397.jpg' },
  { label: 'Classic 350 (Cruiser Bike)', path: '/src/assets/images/vehicle_classic_bike_1797868934701.jpg' },
  { label: 'Honda Activa 6G (SVG)', path: '/src/assets/images/activa.svg' },
  { label: 'KTM Duke 200 (SVG)', path: '/src/assets/images/duke200.svg' },
];

export const INITIAL_VEHICLES: Vehicle[] = [
  {
    vehicleId: 1,
    vehicleName: 'Hyundai Creta SX',
    brand: 'Hyundai',
    category: 'SUV',
    description:
      'Refined mid-size SUV built for highway comfort and family road trips. Includes panoramic sunroof, rear AC vents, cruise control, dual airbags, and generous boot capacity.',
    pricePerDay: 3200,
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seatingCapacity: 5,
    imageUrl: '/src/assets/images/vehicle_creta_1797868933086.jpg',
    availabilityStatus: 'AVAILABLE',
  },
  {
    vehicleId: 2,
    vehicleName: 'Maruti Swift ZXi',
    brand: 'Maruti Suzuki',
    category: 'Hatchback',
    description:
      'Agile, fuel-efficient city hatchback suited for daily commutes, campus errands, and weekend drives. Features keyless entry, touchscreen audio, and easy urban parking.',
    pricePerDay: 1600,
    fuelType: 'Petrol',
    transmission: 'Manual',
    seatingCapacity: 5,
    imageUrl: '/src/assets/images/vehicle_swift_1797868936292.jpg',
    availabilityStatus: 'AVAILABLE',
  },
  {
    vehicleId: 3,
    vehicleName: 'Tata Nexon XZ+',
    brand: 'Tata Motors',
    category: 'SUV',
    description:
      '5-star safety-rated compact SUV engineered with strong ground clearance, multi-drive modes, automatic climate control, and confident highway composure.',
    pricePerDay: 2650,
    fuelType: 'Diesel',
    transmission: 'Automatic',
    seatingCapacity: 5,
    imageUrl: '/src/assets/images/vehicle_nexon_1797868936371.jpg',
    availabilityStatus: 'AVAILABLE',
  },
  {
    vehicleId: 4,
    vehicleName: 'Mahindra Thar LX 4x4',
    brand: 'Mahindra',
    category: 'SUV',
    description:
      'Rugged four-wheel-drive adventure SUV with high ground clearance, hill-descent control, and weather-ready cabin made for ghat roads and coastal trail escapes.',
    pricePerDay: 4200,
    fuelType: 'Diesel',
    transmission: 'Manual',
    seatingCapacity: 4,
    imageUrl: '/src/assets/images/vehicle_thar_1797868936397.jpg',
    availabilityStatus: 'AVAILABLE',
  },
  {
    vehicleId: 5,
    vehicleName: 'Royal Enfield Classic 350',
    brand: 'Royal Enfield',
    category: 'Cruiser Bike',
    description:
      'Iconic 350cc cruiser motorcycle delivering smooth low-end torque, dual-channel ABS, upright touring posture, and timeless chrome-and-navy styling.',
    pricePerDay: 1150,
    fuelType: 'Petrol',
    transmission: 'Manual',
    seatingCapacity: 2,
    imageUrl: '/src/assets/images/vehicle_classic_bike_1797868934701.jpg',
    availabilityStatus: 'AVAILABLE',
  },
  {
    vehicleId: 6,
    vehicleName: 'Honda Activa 6G',
    brand: 'Honda',
    category: 'Scooter',
    description:
      'Reliable automatic scooter built for quick city hops and student commuting. Lightweight handling, under-seat storage, and silent electric start.',
    pricePerDay: 550,
    fuelType: 'Petrol',
    transmission: 'Automatic',
    seatingCapacity: 2,
    imageUrl: '/src/assets/images/activa.svg',
    availabilityStatus: 'AVAILABLE',
  },
  {
    vehicleId: 7,
    vehicleName: 'KTM Duke 200',
    brand: 'KTM',
    category: 'Sports Bike',
    description:
      'Sharp naked streetfighter with liquid-cooled 200cc performance, trellis frame agility, dual-channel ABS, and crisp digital instrumentation.',
    pricePerDay: 1350,
    fuelType: 'Petrol',
    transmission: 'Manual',
    seatingCapacity: 2,
    imageUrl: '/src/assets/images/duke200.svg',
    availabilityStatus: 'AVAILABLE',
  },
];

export const INITIAL_CUSTOMERS: CustomerUser[] = [
  {
    userId: 101,
    fullName: 'Ananya Kulkarni',
    email: 'ananya.k@example.in',
    phone: '+91 98450 11223',
    passwordHash: '',
    createdAt: '2026-11-12',
  },
  {
    userId: 102,
    fullName: 'Rohan Deshmukh',
    email: 'rohan.d@example.in',
    phone: '+91 99001 44556',
    passwordHash: '',
    createdAt: '2026-11-28',
  },
];

export const INITIAL_BOOKINGS: BookingRecord[] = [
  {
    bookingId: 5001,
    userId: 101,
    customerName: 'Ananya Kulkarni',
    customerEmail: 'ananya.k@example.in',
    vehicleId: 1,
    vehicleName: 'Hyundai Creta SX',
    brand: 'Hyundai',
    pickupDate: '2026-12-26',
    returnDate: '2026-12-29',
    pickupLocation: 'Indiranagar Hub, Bengaluru',
    totalAmount: 9600,
    bookingStatus: 'CONFIRMED',
    paymentMethod: 'Demo Online Payment',
    paymentStatus: 'PAID',
    bookingDate: '2026-12-18',
  },
  {
    bookingId: 5002,
    userId: 102,
    customerName: 'Rohan Deshmukh',
    customerEmail: 'rohan.d@example.in',
    vehicleId: 5,
    vehicleName: 'Royal Enfield Classic 350',
    brand: 'Royal Enfield',
    pickupDate: '2026-12-28',
    returnDate: '2026-12-30',
    pickupLocation: 'Mysuru Central Hub',
    totalAmount: 2300,
    bookingStatus: 'PENDING',
    paymentMethod: 'Pay on Pickup',
    paymentStatus: 'PENDING',
    bookingDate: '2026-12-20',
  },
];

export const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    paymentId: 9001,
    bookingId: 5001,
    customerName: 'Ananya Kulkarni',
    vehicleName: 'Hyundai Creta SX',
    amount: 9600,
    paymentMethod: 'Demo Online Payment',
    paymentStatus: 'PAID',
    paymentDate: '2026-12-18',
  },
  {
    paymentId: 9002,
    bookingId: 5002,
    customerName: 'Rohan Deshmukh',
    vehicleName: 'Royal Enfield Classic 350',
    amount: 2300,
    paymentMethod: 'Pay on Pickup',
    paymentStatus: 'PENDING',
    paymentDate: '2026-12-20',
  },
];

export function formatINR(value: number): string {
  return '₹' + Math.round(value || 0).toLocaleString('en-IN');
}

export function daysBetween(pickup: string, drop: string): number {
  if (!pickup || !drop) return 0;
  const start = new Date(pickup + 'T00:00:00').getTime();
  const end = new Date(drop + 'T00:00:00').getTime();
  const diff = (end - start) / (1000 * 60 * 60 * 24);
  return diff > 0 ? Math.round(diff) : 0;
}

export function hasOverlap(
  bookings: BookingRecord[],
  vehicleId: number,
  pickupDate: string,
  returnDate: string,
  ignoreBookingId?: number
): boolean {
  return bookings.some(
    (b) =>
      b.vehicleId === vehicleId &&
      b.bookingId !== ignoreBookingId &&
      (b.bookingStatus === 'PENDING' || b.bookingStatus === 'CONFIRMED') &&
      b.pickupDate < returnDate &&
      b.returnDate > pickupDate
  );
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const JAVA_PROJECT_MAP: Array<{ group: string; path: string; role: string }> = [
  { group: 'Build & Config', path: 'RideNest/pom.xml', role: 'Maven WAR build, JDK 17, Jakarta Servlet 6.0.0, MySQL Connector/J, Gson, jBCrypt' },
  { group: 'Build & Config', path: 'RideNest/src/main/webapp/WEB-INF/web.xml', role: 'Jakarta EE 6.0 descriptor, servlet mappings, HttpOnly session cookie, AuthFilter' },
  { group: 'Build & Config', path: 'RideNest/src/main/resources/db.properties.example', role: 'Externalized JDBC database URL, username, and password template' },
  { group: 'Database', path: 'RideNest/database/vehicle_rental.sql', role: 'MySQL schema (users, admins, vehicles, bookings, payments, reviews) + sample fleet' },
  { group: 'Java Models', path: 'RideNest/src/main/java/com/ridenest/model/Person.java', role: 'Abstract OOP base class implementing Identifiable' },
  { group: 'Java Models', path: 'RideNest/src/main/java/com/ridenest/model/User.java', role: 'Customer model extending Person' },
  { group: 'Java Models', path: 'RideNest/src/main/java/com/ridenest/model/Admin.java', role: 'Administrator model extending Person' },
  { group: 'Java Models', path: 'RideNest/src/main/java/com/ridenest/model/Vehicle.java', role: 'Vehicle catalog entity' },
  { group: 'Java Models', path: 'RideNest/src/main/java/com/ridenest/model/Booking.java', role: 'Reservation entity with joined customer/vehicle/payment fields' },
  { group: 'Java Models', path: 'RideNest/src/main/java/com/ridenest/model/Payment.java', role: 'Demonstration payment record entity' },
  { group: 'Java DAOs', path: 'RideNest/src/main/java/com/ridenest/dao/UserDAO.java', role: 'PreparedStatement CRUD for customers and admins' },
  { group: 'Java DAOs', path: 'RideNest/src/main/java/com/ridenest/dao/VehicleDAO.java', role: 'Dynamic search, filter, sort, CRUD, and date-based availability' },
  { group: 'Java DAOs', path: 'RideNest/src/main/java/com/ridenest/dao/BookingDAO.java', role: 'Transactional booking creation using SELECT ... FOR UPDATE row locking' },
  { group: 'Java DAOs', path: 'RideNest/src/main/java/com/ridenest/dao/PaymentDAO.java', role: 'Payment history listing and status updates' },
  { group: 'Java Servlets', path: 'RideNest/src/main/java/com/ridenest/servlet/RegisterServlet.java', role: 'POST /api/register with validation & BCrypt password hashing' },
  { group: 'Java Servlets', path: 'RideNest/src/main/java/com/ridenest/servlet/LoginServlet.java', role: 'POST/GET /api/login with session ID rotation' },
  { group: 'Java Servlets', path: 'RideNest/src/main/java/com/ridenest/servlet/LogoutServlet.java', role: 'POST /api/logout session invalidation' },
  { group: 'Java Servlets', path: 'RideNest/src/main/java/com/ridenest/servlet/VehicleServlet.java', role: 'GET /api/vehicles & /api/vehicles/{id} with date availability' },
  { group: 'Java Servlets', path: 'RideNest/src/main/java/com/ridenest/servlet/BookingServlet.java', role: 'GET/POST /api/bookings with server-side price recalculation' },
  { group: 'Java Servlets', path: 'RideNest/src/main/java/com/ridenest/servlet/CancelBookingServlet.java', role: 'POST /api/bookings/cancel verifying customer ownership' },
  { group: 'Java Servlets', path: 'RideNest/src/main/java/com/ridenest/servlet/ProfileServlet.java', role: 'GET/PUT/POST /api/profile for contact info and password change' },
  { group: 'Java Servlets', path: 'RideNest/src/main/java/com/ridenest/servlet/AdminLoginServlet.java', role: 'POST /api/admin/login BCrypt admin verification' },
  { group: 'Java Servlets', path: 'RideNest/src/main/java/com/ridenest/servlet/AdminServlet.java', role: 'GET/POST/PUT/DELETE /api/admin/* dashboard & fleet management API' },
  { group: 'Java Utils', path: 'RideNest/src/main/java/com/ridenest/util/DBConnection.java', role: 'JDBC connection helper reading env vars or db.properties' },
  { group: 'Java Utils', path: 'RideNest/src/main/java/com/ridenest/util/PasswordUtil.java', role: 'jBCrypt hashing + CLI helper to generate admin hashes' },
  { group: 'Java Utils', path: 'RideNest/src/main/java/com/ridenest/util/AuthFilter.java', role: 'Servlet filter enforcing UTF-8, security headers, and route protection' },
  { group: 'Java Utils', path: 'RideNest/src/main/java/com/ridenest/util/ValidationUtil.java', role: 'Server-side email, phone, password, status, and URL validation' },
  { group: 'Java Utils', path: 'RideNest/src/main/java/com/ridenest/util/JsonUtil.java', role: 'Gson helper for standardized JSON API responses' },
  { group: 'Frontend (Pure Web)', path: 'RideNest/src/main/webapp/*.html', role: 'All 10 standalone HTML5 pages (Home, Fleet, Details, Auth, Booking, Profile, Admin)' },
  { group: 'Frontend (Pure Web)', path: 'RideNest/src/main/webapp/css/style.css', role: 'Pure responsive CSS3 design system (Navy, White, Orange)' },
  { group: 'Frontend (Pure Web)', path: 'RideNest/src/main/webapp/js/*.js', role: 'Vanilla JS Fetch API controllers (main.js, auth.js, vehicles.js, booking.js)' },
  { group: 'Documentation', path: 'RideNest/README.md', role: 'Complete VS Code, JDK 17, MySQL, Maven, and Tomcat 10.1 setup guide' },
];
