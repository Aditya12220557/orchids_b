import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
  {
    pgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PG",
      required: [true, "PG reference is required"],
      index: true,
    },
    roomNumber: {
      type: String,
      required: [true, "Room number is required"],
      trim: true,
    },
    title: {
      type: String,
      required: [true, "Room title is required"],
      trim: true,
    },
    roomType: {
      type: String,
      enum: ["1 Seater", "2 Seater", "3 Seater", "4 Seater"],
      required: [true, "Room type is required"],
    },
    capacity: {
      type: Number,
      required: [true, "Capacity is required"],
      min: 1,
      max: 6,
    },
    monthlyRate: {
      type: Number,
      required: [true, "Monthly rate is required"],
      min: 0,
    },
    originalRate: {
      type: Number,
      default: 0,
      min: 0,
    },
    securityDeposit: {
      type: Number,
      default: 0,
      min: 0,
    },
    description: {
      type: String,
      required: [true, "Room description is required"],
      trim: true,
    },
    amenities: {
      type: [String],
      default: [],
    },
    image: {
      type: String,
      trim: true,
      default:
        "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=82",
    },
    images: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ["vacant", "occupied"],
      default: "vacant",
    },
  },
  { timestamps: true }
);

roomSchema.index({ pgId: 1, roomNumber: 1 }, { unique: true });

export const Room = mongoose.model("Room", roomSchema);

