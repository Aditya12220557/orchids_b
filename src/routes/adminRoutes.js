import express from "express";
import mongoose from "mongoose";
import { PG } from "../models/PG.js";
import { Room } from "../models/Room.js";
import { BookingRequest } from "../models/BookingRequest.js";
import {
  createAdminToken,
  getAdminEmail,
  getAdminPassword,
  requireAdmin,
} from "../middleware/adminAuth.js";

const router = express.Router();

// POST /api/admin/login
router.post("/login", (req, res) => {
  const { email, password } = req.body || {};
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!normalizedEmail || !password || normalizedEmail !== getAdminEmail() || password !== getAdminPassword()) {
    return res.status(401).json({ error: "Invalid admin email or password." });
  }
  const token = createAdminToken();
  return res.json({ token });
});

// Protect all routes below with admin auth
router.use(requireAdmin);

// GET /api/admin/overview
router.get("/overview", async (_req, res, next) => {
  try {
    const [totalPgs, totalRooms, vacantRooms, occupiedRooms, pendingRequests, totalRequests] =
      await Promise.all([
        PG.countDocuments(),
        Room.countDocuments(),
        Room.countDocuments({ status: "vacant" }),
        Room.countDocuments({ status: "occupied" }),
        BookingRequest.countDocuments({ status: "pending" }),
        BookingRequest.countDocuments(),
      ]);

    res.json({
      totalPgs,
      totalRooms,
      vacantRooms,
      occupiedRooms,
      pendingRequests,
      totalRequests,
    });
  } catch (error) {
    next(error);
  }
});

// --- PG Management ---
router.get("/pgs", async (_req, res, next) => {
  try {
    const pgs = await PG.find().sort({ createdAt: -1 }).lean();
    res.json({ pgs });
  } catch (error) {
    next(error);
  }
});

router.post("/pgs", async (req, res, next) => {
  try {
    const {
      name,
      location,
      address,
      mapUrl,
      description,
      genderPreference,
      amenities,
      image,
      contactPhone,
      contactEmail,
    } = req.body;

    if (!name || !location || !description) {
      return res.status(400).json({ error: "Name, location, and description are required." });
    }

    const pg = await PG.create({
      name,
      location,
      address: address || "",
      mapUrl: mapUrl || "",
      description,
      genderPreference: genderPreference || "Co-ed",
      amenities: Array.isArray(amenities)
        ? amenities
        : typeof amenities === "string"
          ? amenities
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
      image:
        image ||
        "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85",
      contactPhone: contactPhone || "",
      contactEmail: contactEmail || "",
    });

    res.status(201).json({ pg });
  } catch (error) {
    next(error);
  }
});

router.patch("/pgs/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid PG ID." });
    }

    const updates = { ...req.body };
    if (typeof updates.amenities === "string") {
      updates.amenities = updates.amenities
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (updates.roomType && updates.capacity === undefined) {
      updates.capacity = Number(String(updates.roomType).match(/\d+/)?.[0] || 1);
    }
    if (Array.isArray(updates.images)) {
      updates.images = updates.images.map((s) => String(s).trim()).filter(Boolean);
      if (updates.images.length > 0 && !updates.image) {
        updates.image = updates.images[0];
      }
    }

    const pg = await PG.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!pg) {
      return res.status(404).json({ error: "PG not found." });
    }
    res.json({ pg });
  } catch (error) {
    next(error);
  }
});

router.delete("/pgs/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid PG ID." });
    }
    const pg = await PG.findByIdAndDelete(id);
    if (!pg) {
      return res.status(404).json({ error: "PG not found." });
    }
    await Promise.all([
      Room.deleteMany({ pgId: id }),
      BookingRequest.deleteMany({ pgId: id }),
    ]);
    res.json({ message: "PG and its rooms deleted." });
  } catch (error) {
    next(error);
  }
});

// --- Room Management ---
router.get("/rooms", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.pgId) {
      if (!mongoose.isValidObjectId(req.query.pgId)) {
        return res.status(400).json({ error: "Invalid pgId." });
      }
      filter.pgId = req.query.pgId;
    }
    if (req.query.status === "vacant" || req.query.status === "occupied") {
      filter.status = req.query.status;
    }

    const rooms = await Room.find(filter)
      .populate("pgId", "name location")
      .sort({ createdAt: -1 })
      .lean();
    res.json({ rooms });
  } catch (error) {
    next(error);
  }
});

router.post("/rooms", async (req, res, next) => {
  try {
    const {
      pgId,
      roomNumber,
      title,
      roomType,
      capacity,
      monthlyRate,
      originalRate,
      securityDeposit,
      description,
      amenities,
      image,
      images,
      status,
    } = req.body;

    if (!pgId || !roomNumber || !title || !roomType || monthlyRate === undefined || !description) {
      return res.status(400).json({
        error: "pgId, roomNumber, title, roomType, monthlyRate, and description are required.",
      });
    }

    if (!mongoose.isValidObjectId(pgId)) {
      return res.status(400).json({ error: "Invalid pgId." });
    }

    const pg = await PG.findById(pgId);
    if (!pg) {
      return res.status(404).json({ error: "PG not found." });
    }

    const parsedCapacity =
      capacity !== undefined
        ? Number(capacity)
        : Number(String(roomType).match(/\d+/)?.[0] || 1);

    const normalizedImages = Array.isArray(images)
      ? images.map((s) => String(s).trim()).filter(Boolean)
      : image
        ? [String(image).trim()]
        : [];
    const primaryImage =
      image ||
      normalizedImages[0] ||
      "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=82";

    const room = await Room.create({
      pgId,
      roomNumber: String(roomNumber).trim(),
      title: String(title).trim(),
      roomType,
      capacity: parsedCapacity,
      monthlyRate: Number(monthlyRate),
      originalRate: originalRate ? Number(originalRate) : 0,
      securityDeposit: securityDeposit ? Number(securityDeposit) : 0,
      description: String(description).trim(),
      amenities: Array.isArray(amenities)
        ? amenities
        : typeof amenities === "string"
          ? amenities
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : [],
      image: primaryImage,
      images: normalizedImages.length > 0 ? normalizedImages : [primaryImage],
      status: status === "occupied" ? "occupied" : "vacant",
    });

    const populated = await Room.findById(room._id).populate("pgId", "name location").lean();
    res.status(201).json({ room: populated });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ error: "Room number already exists in this PG." });
    }
    next(error);
  }
});

router.patch("/rooms/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid room ID." });
    }

    const updates = { ...req.body };
    if (typeof updates.amenities === "string") {
      updates.amenities = updates.amenities
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (updates.roomType && updates.capacity === undefined) {
      updates.capacity = Number(String(updates.roomType).match(/\d+/)?.[0] || 1);
    }
    if (Array.isArray(updates.images)) {
      updates.images = updates.images.map((s) => String(s).trim()).filter(Boolean);
      if (updates.images.length > 0 && !updates.image) {
        updates.image = updates.images[0];
      }
    }

    const room = await Room.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).populate("pgId", "name location");

    if (!room) {
      return res.status(404).json({ error: "Room not found." });
    }

    res.json({ room });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ error: "Room number already exists in this PG." });
    }
    next(error);
  }
});

router.delete("/rooms/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid room ID." });
    }
    const room = await Room.findByIdAndDelete(id);
    if (!room) {
      return res.status(404).json({ error: "Room not found." });
    }
    await BookingRequest.deleteMany({ roomId: id });
    res.json({ message: "Room deleted." });
  } catch (error) {
    next(error);
  }
});

// --- Booking Requests Management ---
router.get("/bookings", async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && ["pending", "approved", "rejected"].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const bookings = await BookingRequest.find(filter)
      .populate("pgId", "name location")
      .populate("roomId", "roomNumber title roomType monthlyRate status")
      .sort({ createdAt: -1 })
      .lean();

    res.json({ bookings });
  } catch (error) {
    next(error);
  }
});

router.patch("/bookings/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid booking ID." });
    }

    const { status, adminNote, markRoomOccupied } = req.body;
    if (status && !["pending", "approved", "rejected"].includes(status)) {
      return res.status(400).json({ error: "Invalid status value." });
    }

    const booking = await BookingRequest.findById(id);
    if (!booking) {
      return res.status(404).json({ error: "Booking request not found." });
    }

    if (status) booking.status = status;
    if (adminNote !== undefined) booking.adminNote = String(adminNote);
    await booking.save();

    if (status === "approved" && markRoomOccupied) {
      await Room.findByIdAndUpdate(booking.roomId, { status: "occupied" });
    }

    const populated = await BookingRequest.findById(booking._id)
      .populate("pgId", "name location")
      .populate("roomId", "roomNumber title roomType monthlyRate status")
      .lean();

    res.json({ booking: populated });
  } catch (error) {
    next(error);
  }
});

export default router;

