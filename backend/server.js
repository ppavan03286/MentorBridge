import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import morgan from "morgan";
import http from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";

import { connectDB } from "./config/db.js";

import auth from "./routes/auth.js";
import users from "./routes/users.js";
import requests from "./routes/requests.js";
import sessions from "./routes/sessions.js";
import resources from "./routes/resources.js";
import messages from "./routes/messages.js";
import reviews from "./routes/reviews.js";
import admin from "./routes/admin.js";

dotenv.config();

const app = express();
const server = http.createServer(app);

// ==========================================
// CORS CONFIGURATION
// ==========================================



const corsOptions = {
  origin: true,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));

// ==========================================
// MIDDLEWARE
// ==========================================

app.use(express.json());
app.use(morgan("dev"));

// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "MentorBridge API",
  });
});

// ==========================================
// API ROUTES
// ==========================================

app.use("/api/auth", auth);
app.use("/api/users", users);
app.use("/api/requests", requests);
app.use("/api/sessions", sessions);
app.use("/api/resources", resources);
app.use("/api/messages", messages);
app.use("/api/reviews", reviews);
app.use("/api/admin", admin);

// ==========================================
// ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {
  console.error("Server Error:", err);

  res.status(500).json({
    message: err.message || "Server error",
  });
});

// ==========================================
// SOCKET.IO
// ==========================================

const io = new Server(server, {
  cors: {
    origin: true,
    credentials: true,
    methods: ["GET", "POST"],
  },
});

// Authenticate socket connections using the same JWT as the REST API.
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("Authentication required"));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded.id) return next(new Error("Invalid authentication token"));
    socket.data.userId = String(decoded.id);
    next();
  } catch {
    next(new Error("Invalid or expired token"));
  }
});

io.on("connection", (socket) => {
  const userRoom = `user:${socket.data.userId}`;
  socket.join(userRoom);
  console.log("Authenticated chat socket connected:", socket.data.userId);

  socket.on("disconnect", () => {
    console.log("Chat socket disconnected:", socket.data.userId);
  });
});

// Make Socket.IO available to REST controllers so saved messages can notify recipients.
app.set("io", io);

// ==========================================
// START SERVER
// ==========================================

const port = process.env.PORT || 5000;

connectDB()
  .then(() => {
    server.listen(port, () => {
      console.log(`API running on ${port}`);
    });
  })
  .catch((e) => {
    console.error("Database connection failed:", e);
    process.exit(1);
  });