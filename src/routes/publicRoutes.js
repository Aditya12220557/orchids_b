import express from "express";
import mongoose from "mongoose";
import { PG } from "../models/PG.js";
import { Room } from "../models/Room.js";
import { BookingRequest } from "../models/BookingRequest.js";
import { User } from "../models/User.js";
import {
  createAdminToken,
  createSessionToken,
  getAdminEmail,
  getAdminPassword,
  hashPassword,
  verifyPassword,
} from "../middleware/adminAuth.js";

const router = express.Router();

// POST /api/auth/signup - Register a regular user
router.post("/auth/signup", async (req, res, next) => {
  try {
    const { fullName, email, phone, password } = req.body || {};
    if (!fullName || !email || !phone || !password) {
      return res.status(400).json({
        error: "Full name, email, phone number, and password are required.",
      });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters." });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (normalizedEmail === getAdminEmail()) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const user = await User.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      phone: String(phone).trim(),
      passwordHash: hashPassword(String(password)),
    });

    const token = createSessionToken({ role: "user", userId: String(user._id) });
    res.status(201).json({
      role: "user",
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/auth/login - Sign in as user or admin
router.post("/auth/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!normalizedEmail || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    // Check admin credentials first
    if (normalizedEmail === getAdminEmail() && password === getAdminPassword()) {
      return res.json({
        role: "admin",
        token: createAdminToken(),
        user: {
          fullName: "Administrator",
          email: normalizedEmail,
        },
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user || !verifyPassword(String(password), user.passwordHash)) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = createSessionToken({ role: "user", userId: String(user._id) });
    return res.json({
      role: "user",
      token,
      user: {
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/pgs - List all active PGs with room availability summary
router.get("/pgs", async (_req, res, next) => {
  try {
    const pgs = await PG.find({ isActive: true }).sort({ createdAt: 1 }).lean();
    const rooms = await Room.find({ pgId: { $in: pgs.map((p) => p._id) } }).lean();

    const roomsByPg = new Map();
    for (const room of rooms) {
      const key = String(room.pgId);
      if (!roomsByPg.has(key)) roomsByPg.set(key, []);
      roomsByPg.get(key).push(room);
    }

    const enriched = pgs.map((pg) => {
      const pgRooms = roomsByPg.get(String(pg._id)) || [];
      const vacantRooms = pgRooms.filter((r) => r.status === "vacant");
      const rates = pgRooms.map((r) => r.monthlyRate);
      return {
        ...pg,
        totalRooms: pgRooms.length,
        vacantRoomsCount: vacantRooms.length,
        startingRate: rates.length > 0 ? Math.min(...rates) : null,
      };
    });

    res.json({ pgs: enriched });
  } catch (error) {
    next(error);
  }
});

// GET /api/pgs/:id - Get single PG and its rooms
router.get("/pgs/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid PG ID" });
    }

    const pg = await PG.findById(id).lean();
    if (!pg) {
      return res.status(404).json({ error: "PG not found" });
    }

    const filter = { pgId: id };
    if (req.query.status === "vacant" || req.query.status === "occupied") {
      filter.status = req.query.status;
    }
    if (req.query.roomType) {
      filter.roomType = req.query.roomType;
    }

    const rooms = await Room.find(filter).sort({ roomNumber: 1 }).lean();
    res.json({ pg, rooms });
  } catch (error) {
    next(error);
  }
});

// GET /api/rooms - List rooms with optional filters
router.get("/rooms", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.pgId) {
      if (!mongoose.isValidObjectId(req.query.pgId)) {
        return res.status(400).json({ error: "Invalid pgId" });
      }
      filter.pgId = req.query.pgId;
    }
    if (req.query.status === "vacant" || req.query.status === "occupied") {
      filter.status = req.query.status;
    }
    if (req.query.roomType) {
      filter.roomType = req.query.roomType;
    }

    const rooms = await Room.find(filter)
      .populate("pgId", "name location genderPreference")
      .sort({ roomNumber: 1 })
      .lean();

    res.json({ rooms });
  } catch (error) {
    next(error);
  }
});

// POST /api/bookings - Submit a room booking request to admin
router.post("/bookings", async (req, res, next) => {
  try {
    const {
      pgId,
      roomId,
      fullName,
      email,
      phone,
      moveInDate,
      durationMonths,
      occupation,
      message,
    } = req.body;

    if (!pgId || !roomId || !fullName || !email || !phone || !moveInDate) {
      return res.status(400).json({
        error: "pgId, roomId, fullName, email, phone, and moveInDate are required.",
      });
    }

    if (!mongoose.isValidObjectId(pgId) || !mongoose.isValidObjectId(roomId)) {
      return res.status(400).json({ error: "Invalid PG or Room ID." });
    }

    const [pg, room] = await Promise.all([PG.findById(pgId), Room.findById(roomId)]);
    if (!pg) {
      return res.status(404).json({ error: "Selected PG was not found." });
    }
    if (!room || String(room.pgId) !== String(pg._id)) {
      return res.status(404).json({ error: "Selected room was not found in this PG." });
    }
    if (room.status !== "vacant") {
      return res.status(409).json({
        error: "This room is currently occupied. Please choose a vacant room.",
      });
    }

    const booking = await BookingRequest.create({
      pgId,
      roomId,
      fullName: String(fullName).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone).trim(),
      moveInDate: String(moveInDate).trim(),
      durationMonths: durationMonths ? Number(durationMonths) : 1,
      occupation: occupation ? String(occupation).trim() : "",
      message: message ? String(message).trim() : "",
      status: "pending",
    });

    const populated = await BookingRequest.findById(booking._id)
      .populate("pgId", "name location")
      .populate("roomId", "roomNumber title roomType monthlyRate")
      .lean();

    res.status(201).json({
      message: "Booking request sent to admin successfully.",
      booking: populated,
    });
  } catch (error) {
    next(error);
  }
});

export default router;

