
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";
import cors from "cors";

// src/utils/appError.ts
var AppError = class extends Error {
  statusCode;
  errors;
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
  }
};
var appError_default = AppError;

// src/middleware/error.middleware.ts
var globalErrorHandler = (err, req, res, next) => {
  let statusCode = 500;
  let message = "Internal Server Error";
  if (err instanceof appError_default) {
    statusCode = err.statusCode;
    message = err.message;
  }
  res.status(statusCode).json({
    success: false,
    message
  });
};
var error_middleware_default = globalErrorHandler;

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/config/db.ts
import { Pool } from "pg";

// src/config/env.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.join(process.cwd(), ".env") });
var env = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expire_in: process.env.JWT_EXPIRES_IN || "7d"
};
var env_default = env;

// src/config/db.ts
var pool = new Pool({
  connectionString: env_default.connection_string
});
var initDB = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role VARCHAR(20) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
        `);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS events (
                id SERIAL PRIMARY KEY,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                category VARCHAR(255) NOT NULL,
                date TIMESTAMPTZ NOT NULL,
                location TEXT NOT NULL,
                total_seats INT NOT NULL CHECK(total_seats > 0),
                available_seats INT NOT NULL CHECK(available_seats >= 0 AND available_seats <= total_seats),
                price DECIMAL(10, 2) NOT NULL CHECK(price >= 0),
                organizer_id INT NOT NULL REFERENCES users(id),
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
        `);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS bookings (
                id SERIAL PRIMARY KEY,
                event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
                attendee_id INT NOT NULL REFERENCES users(id),
                tickets_booked INT NOT NULL CHECK(tickets_booked > 0),
                total_price DECIMAL(10, 2) NOT NULL,
                status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK(status in('confirmed','cancelled')),
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
        `);
    console.log("Database Connected Successfully.");
  } catch (err) {
    console.log(err);
  }
};

// src/modules/auth/auth.service.ts
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
var signUpUserIntoDB = async (payload) => {
  const { name, email, password, role } = payload;
  if (!name || !email || !password) {
    throw new appError_default(400, "Invalid Input");
  }
  const approveRoles = ["attendee", "organizer"];
  if (role && !approveRoles.includes(role)) {
    throw new appError_default(400, "Invalid Input");
  }
  const existUser = await pool.query(
    `SELECT id FROM users WHERE email = $1`,
    [email]
  );
  if (existUser.rowCount && existUser.rowCount > 0) {
    throw new appError_default(409, "Email already registered!");
  }
  const hashPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `INSERT INTO users(name, email, password, role)
         VALUES($1, $2, $3, COALESCE($4, 'attendee'))
         RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashPassword, role]
  );
  return result.rows[0];
};
var loginUserIntoDB = async (payload) => {
  const { email, password } = payload;
  if (!email || !password) {
    throw new appError_default(400, "Bad request");
    ;
  }
  const user = await pool.query(
    `SELECT * FROM users WHERE email = $1`,
    [email]
  );
  if (user.rowCount === 0) {
    throw new appError_default(401, "Invalid email or password");
  }
  const matchedPassword = await bcrypt.compare(password, user?.rows[0]?.password);
  if (!matchedPassword) {
    throw new appError_default(401, "Invalid email or password");
  }
  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role
  };
  const accessToken = jwt.sign(jwtPayload, env_default.jwt_secret, { expiresIn: env_default.jwt_expire_in });
  const currentUser = {
    id: user.rows[0].id,
    name: user.rows[0].name,
    email: user.rows[0].email,
    role: user.rows[0].role
  };
  return {
    token: accessToken,
    user: currentUser
  };
};
var authService = {
  signUpUserIntoDB,
  loginUserIntoDB
};

// src/utils/sendResponse.ts
var sendResponse = (res, data) => {
  res.status(data.statusCode).json({
    success: data.success,
    message: data.message,
    data: data.data,
    error: data.error
  });
};
var sendResponse_default = sendResponse;

// src/modules/auth/auth.controller.ts
var signUpUser = async (req, res) => {
  if (!req.body) {
    throw new appError_default(400, "Invalid Input");
  }
  const result = await authService.signUpUserIntoDB(req.body);
  sendResponse_default(res, {
    statusCode: 201,
    success: true,
    message: "User registered successfully",
    data: result
  });
};
var loginUser = async (req, res) => {
  if (!req.body) {
    throw new appError_default(400, "Invalid Input");
  }
  const result = await authService.loginUserIntoDB(req.body);
  sendResponse_default(res, {
    statusCode: 200,
    success: true,
    message: "Login successful",
    data: result
  });
};
var authController = {
  signUpUser,
  loginUser
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", authController.signUpUser);
router.post("/login", authController.loginUser);
var authRoute = router;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/modules/event/event.service.ts
var createEventInDB = async (payload, organizer_id) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  if (!title || !description || !category || !date || !location || !total_seats || typeof price !== "number" || price < 0) {
    throw new appError_default(400, "Invalid Input");
  }
  const result = await pool.query(`
        INSERT INTO events(title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
        `, [title, description, category, date, location, total_seats, total_seats, price, organizer_id]);
  return result.rows[0];
};
var getAllEventFromDB = async () => {
  const result = await pool.query(`
        SELECT * FROM events ORDER BY created_at DESC
    `);
  return result.rows;
};
var getSingleEventFromDB = async (id) => {
  const event = await pool.query(`
        SELECT * FROM events WHERE id = $1
    `, [id]);
  if (event.rowCount === 0) {
    throw new appError_default(404, "Event not found");
  }
  const organizer = await pool.query(`
        SELECT id, name, email FROM users WHERE id = $1
    `, [event.rows[0].organizer_id]);
  const { created_at, updated_at, ...others } = event.rows[0];
  return {
    ...others,
    organizer: organizer.rows[0],
    created_at,
    updated_at
  };
};
var updateEventIntoDB = async (id, userId, payload) => {
  const event = await pool.query(
    `
        SELECT * FROM events WHERE id = $1
        `,
    [id]
  );
  if (event.rowCount === 0) {
    throw new appError_default(404, "Event not found");
  }
  if (event.rows[0].organizer_id !== userId) {
    throw new appError_default(403, "You can not update this event");
  }
  const { title, description, category, date, location, total_seats, price } = payload;
  if (title !== void 0 && typeof title !== "string") {
    throw new appError_default(400, "Invalid title");
  }
  if (description !== void 0 && typeof description !== "string") {
    throw new appError_default(400, "Invalid description");
  }
  if (category !== void 0 && typeof category !== "string") {
    throw new appError_default(400, "Invalid category");
  }
  if (location !== void 0 && typeof location !== "string") {
    throw new appError_default(400, "Invalid location");
  }
  if (date !== void 0 && isNaN(new Date(date).getTime())) {
    throw new appError_default(400, "Invalid date");
  }
  if (total_seats !== void 0 && (!Number.isInteger(total_seats) || total_seats <= 0)) {
    throw new appError_default(400, "Invalid total_seats");
  }
  if (price !== void 0 && (typeof price !== "number" || price < 0)) {
    throw new appError_default(400, "Invalid price");
  }
  const allowed = ["title", "description", "category", "date", "location", "total_seats", "price"];
  const fields = ["title", "description", "category", "date", "location", "total_seats", "price"];
  const data = fields.map((field) => payload[field] !== void 0);
  if (!data.includes(true)) {
    throw new appError_default(400, "At least one field is required");
  }
  const old = event.rows[0];
  const newTitle = payload.title ?? old.title;
  const newDescription = payload.description ?? old.description;
  const newCategory = payload.category ?? old.category;
  const newDate = payload.date ?? old.date;
  const newLocation = payload.location ?? old.location;
  const newTotal_seats = payload.total_seats ?? old.total_seats;
  const newPrice = payload.price ?? old.price;
  if (!Number.isInteger(newTotal_seats) || newTotal_seats <= 0 || Number(newPrice) < 0 || isNaN(Number(newPrice)) || isNaN(new Date(newDate).getTime())) {
    throw new appError_default(400, "Invalid Input");
  }
  let available_seats = old.available_seats;
  if (payload.total_seats !== void 0) {
    const sold = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
             FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
      [id]
    );
    available_seats = total_seats - Number(sold.rows[0].sold);
    if (available_seats < 0) {
      throw new appError_default(400, "Total seats cannot be less than tickets already sold");
    }
  }
  const result = await pool.query(
    `UPDATE events
         SET title = $1, description = $2, category = $3, date = $4, location = $5,
             total_seats = $6, available_seats = $7, price = $8, updated_at = NOW()
         WHERE id = $9
         RETURNING *`,
    [newTitle, newDescription, newCategory, newDate, newLocation, newTotal_seats, available_seats, newPrice, id]
  );
  return result.rows[0];
};
var deleteEventFromDB = async (id, userId) => {
  const event = await pool.query(`
        SELECT * FROM events WHERE id = $1
    `, [id]);
  if (event.rowCount === 0) {
    throw new appError_default(404, "Event not found");
  }
  if (event.rows[0].organizer_id !== userId) {
    throw new appError_default(403, "You can not delete this event");
  }
  const booking = await pool.query(
    `SELECT id FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
    [id]
  );
  if (booking.rowCount && booking.rowCount > 0) {
    throw new appError_default(400, "Event has confirmed bookings and cannot be deleted");
  }
  await pool.query(`DELETE FROM events WHERE id = $1`, [id]);
};
var eventService = {
  createEventInDB,
  getAllEventFromDB,
  getSingleEventFromDB,
  updateEventIntoDB,
  deleteEventFromDB
};

// src/modules/event/event.controller.ts
var createEvent = async (req, res) => {
  const result = await eventService.createEventInDB(req.body, req.user.id);
  sendResponse_default(res, {
    statusCode: 201,
    success: true,
    message: "Events created successfully",
    data: result
  });
};
var getAllEvent = async (req, res) => {
  const result = await eventService.getAllEventFromDB();
  sendResponse_default(res, {
    statusCode: 200,
    success: true,
    message: "Events retrieved successfully",
    data: result
  });
};
var getSingleEvent = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new appError_default(400, "Invalid id");
  }
  const result = await eventService.getSingleEventFromDB(id);
  sendResponse_default(res, {
    statusCode: 200,
    success: true,
    message: "Event retrieved successfully",
    data: result
  });
};
var updateEvent = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new appError_default(400, "Invalid id");
  }
  const result = await eventService.updateEventIntoDB(id, req.user.id, req.body ?? {});
  sendResponse_default(res, {
    statusCode: 200,
    success: true,
    message: "Event updated successfully",
    data: result
  });
};
var deleteEvent = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new appError_default(400, "Invalid id");
  }
  const result = await eventService.deleteEventFromDB(id, req.user.id);
  sendResponse_default(res, {
    statusCode: 200,
    success: true,
    message: "Event deleted successfully",
    data: null
  });
};
var eventController = {
  createEvent,
  getAllEvent,
  getSingleEvent,
  updateEvent,
  deleteEvent
};

// src/middleware/auth.middleware.ts
import "path";

// src/types/index.ts
var USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer"
};

// src/middleware/auth.middleware.ts
import jwt2 from "jsonwebtoken";
import "os";
var auth = (...roles) => {
  return async (req, res, next) => {
    const tokenTxt = req.headers.authorization;
    if (!tokenTxt) {
      throw new appError_default(401, "Unauthorized Access");
    }
    const token = tokenTxt.startsWith("Bearer ") ? tokenTxt.slice(7) : tokenTxt;
    let userData;
    try {
      userData = jwt2.verify(token, env_default.jwt_secret);
    } catch {
      throw new appError_default(401, "Invalid or expired token");
    }
    if (!userData) {
      throw new appError_default(401, "Unauthorized access");
    }
    const currentUser = await pool.query(
      `
            SELECT * FROM users WHERE id = $1
            `,
      [userData.id]
    );
    if (currentUser.rowCount === 0) {
      throw new appError_default(401, "User does not exist");
    }
    if (roles.length > 0 && !roles.includes(currentUser.rows[0].role)) {
      throw new appError_default(403, "Forbidden access");
    }
    req.user = {
      id: userData.id,
      role: userData.role
    };
    next();
  };
};
var auth_middleware_default = auth;

// src/modules/event/event.route.ts
var router2 = Router2();
router2.post("/", auth_middleware_default(USER_ROLE.organizer), eventController.createEvent);
router2.get("/", eventController.getAllEvent);
router2.get("/:id", eventController.getSingleEvent);
router2.patch("/:id", auth_middleware_default(), eventController.updateEvent);
router2.delete("/:id", auth_middleware_default(), eventController.deleteEvent);
var eventRoute = router2;

// src/modules/booking/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.service.ts
var bookEventTicketsInDB = async (payload, id) => {
  const { event_id, tickets_booked } = payload;
  if (!Number.isInteger(event_id) || event_id <= 0 || !Number.isInteger(tickets_booked) || tickets_booked <= 0) {
    throw new appError_default(400, "Validation Error");
  }
  const event = await pool.query(
    `
        SELECT * FROM events WHERE id = $1
            `,
    [event_id]
  );
  if (event.rowCount === 0) {
    throw new appError_default(404, "Event not found");
  }
  if (event.rows[0].organizer_id === id) {
    throw new appError_default(403, "Organizers cannot book their own events");
  }
  if (event.rows[0].date < /* @__PURE__ */ new Date()) {
    throw new appError_default(400, "The event date has already passed");
  }
  if (event.rows[0].available_seats < tickets_booked) {
    throw new appError_default(400, "Sold Out / Insufficient seats");
  }
  const totalPrice = event.rows[0].price * tickets_booked;
  const currentAvailableSeat = event.rows[0].available_seats - tickets_booked;
  await pool.query(
    `
        UPDATE events SET
        available_seats = $1,
        updated_at = NOW() WHERE id = $2
        `,
    [currentAvailableSeat, event_id]
  );
  const result = await pool.query(`
        INSERT INTO bookings(event_id, attendee_id, tickets_booked, total_price, status)
        VALUES($1, $2, $3, $4, $5) RETURNING *
        `, [event.rows[0].id, id, tickets_booked, totalPrice, "confirmed"]);
  return result.rows[0];
};
var getUserBookingFromDB = async (id) => {
  const result = await pool.query(
    `SELECT b.id,
                json_build_object('id', e.id, 'title', e.title, 'date', e.date, 'location', e.location) AS event,
                b.tickets_booked,
                b.total_price,
                b.status,
                b.created_at
        FROM bookings b
        JOIN events e ON b.event_id = e.id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC`,
    [id]
  );
  return result.rows;
};
var cancelBookingInDB = async (bookingId, id) => {
  const booking = await pool.query(
    `
        SELECT * FROM bookings WHERE id = $1
        `,
    [bookingId]
  );
  if (booking.rowCount === 0) {
    throw new appError_default(404, "Booking not found");
  }
  const bookingData = booking.rows[0];
  if (bookingData.attendee_id !== id) {
    throw new appError_default(403, "You can not cancel this booking");
  }
  if (bookingData.status === "cancelled") {
    throw new appError_default(409, "Booking is already cancelled");
  }
  const event = await pool.query(
    `SELECT date FROM events WHERE id = $1`,
    [bookingData.event_id]
  );
  if (new Date(event.rows[0].date) < /* @__PURE__ */ new Date()) {
    throw new appError_default(400, "A booking cannot be cancelled after the event has started");
  }
  const result = await pool.query(
    `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
         WHERE id = $1 RETURNING *`,
    [bookingId]
  );
  await pool.query(
    `UPDATE events SET available_seats = available_seats + $1, updated_at = NOW()
         WHERE id = $2`,
    [bookingData.tickets_booked, bookingData.event_id]
  );
  return result.rows[0];
};
var bookingService = {
  bookEventTicketsInDB,
  getUserBookingFromDB,
  cancelBookingInDB
};

// src/modules/booking/booking.controller.ts
var bookEventTickets = async (req, res) => {
  const result = await bookingService.bookEventTicketsInDB(req.body, req.user.id);
  sendResponse_default(res, {
    statusCode: 201,
    success: true,
    message: "Tickets booked successfully",
    data: result
  });
};
var getUserBooking = async (req, res) => {
  const result = await bookingService.getUserBookingFromDB(req.user.id);
  sendResponse_default(res, {
    statusCode: 200,
    success: true,
    message: "Bookings retrieved successfully",
    data: result
  });
};
var cancelBooking = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new appError_default(400, "Invalid id");
  }
  const result = await bookingService.cancelBookingInDB(id, req.user.id);
  sendResponse_default(res, {
    statusCode: 200,
    success: true,
    message: "Booking cancelled successfully",
    data: result
  });
};
var bookingController = {
  bookEventTickets,
  getUserBooking,
  cancelBooking
};

// src/modules/booking/booking.route.ts
var router3 = Router3();
router3.post("/", auth_middleware_default(USER_ROLE.attendee, USER_ROLE.organizer), bookingController.bookEventTickets);
router3.get("/", auth_middleware_default(), bookingController.getUserBooking);
router3.patch("/:id/cancel", auth_middleware_default(), bookingController.cancelBooking);
var bookingRoute = router3;

// src/app.ts
var app = express();
var corsOptions = {
  origin: ["http://localhost:5000"],
  credentials: true
};
app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);
app.get("/", (req, res) => {
  res.send("Server is running...");
});
app.use(error_middleware_default);
var app_default = app;

// src/server.ts
initDB();
if (!process.env.VERCEL) {
  app_default.listen(env_default.port, () => {
    console.log(`Server is running on port ${env_default.port}`);
  });
}
var server_default = app_default;
export {
  server_default as default
};
//# sourceMappingURL=server.js.map