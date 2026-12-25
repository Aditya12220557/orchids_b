import { PG } from "./models/PG.js";
import { Room } from "./models/Room.js";
import { connectDB, disconnectDB } from "./config/db.js";

export async function seedIfEmpty() {
  const existingCount = await PG.countDocuments();
  if (existingCount > 0) {
    return false;
  }

  const [koramangalaPG, indiranagarPG] = await PG.insertMany([
    {
      name: "Orchids Residency — Koramangala",
      location: "Koramangala 4th Block, Bengaluru",
      address: "42, 1st Main Road, Koramangala 4th Block, Bengaluru 560034",
      description:
        "A calm, sunlit boutique PG tucked into tree-lined Koramangala, designed for students and young professionals who value quiet mornings, warm meals, and thoughtful spaces.",
      genderPreference: "Co-ed",
      amenities: [
        "High-speed WiFi",
        "Home-style Meals",
        "Daily Housekeeping",
        "Laundry Service",
        "Power Backup",
        "24/7 Security",
      ],
      image:
        "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85",
      contactPhone: "+91 98450 11223",
      contactEmail: "koramangala@orchidsresidency.in",
      isActive: true,
    },
    {
      name: "Orchids Residency — Indiranagar",
      location: "Indiranagar 100 Feet Road, Bengaluru",
      address: "18, 12th Main Road, HAL 2nd Stage, Indiranagar, Bengaluru 560008",
      description:
        "Warm neutral interiors, spacious balconies, and walkable access to metro stations and cafés. Built for effortless long-term stays with community lounges.",
      genderPreference: "Girls",
      amenities: [
        "High-speed WiFi",
        "Nutritious Breakfast & Dinner",
        "Biometric Access",
        "Study Lounge",
        "Housekeeping",
        "RO Drinking Water",
      ],
      image:
        "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85",
      contactPhone: "+91 98450 44556",
      contactEmail: "indiranagar@orchidsresidency.in",
      isActive: true,
    },
  ]);

  await Room.insertMany([
    {
      pgId: koramangalaPG._id,
      roomNumber: "101",
      title: "Sunlight Single Studio",
      roomType: "1 Seater",
      capacity: 1,
      monthlyRate: 16500,
      securityDeposit: 20000,
      description:
        "Private 1-seater room with an orthopedic single bed, dedicated work desk, ergonomic chair, wardrobe, and attached balcony.",
      amenities: ["Attached Washroom", "AC", "Study Desk", "Wardrobe", "Balcony"],
      image:
        "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=82",
      status: "vacant",
    },
    {
      pgId: koramangalaPG._id,
      roomNumber: "102",
      title: "Twin Sharing Deluxe",
      roomType: "2 Seater",
      capacity: 2,
      monthlyRate: 10500,
      securityDeposit: 15000,
      description:
        "Spacious 2-seater twin room with two separate beds, individual lockable wardrobes, reading lamps, and plenty of natural light.",
      amenities: ["Attached Washroom", "AC", "2 Study Desks", "Individual Wardrobes"],
      image:
        "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=82",
      status: "vacant",
    },
    {
      pgId: koramangalaPG._id,
      roomNumber: "201",
      title: "Garden Triple Suite",
      roomType: "3 Seater",
      capacity: 3,
      monthlyRate: 8200,
      securityDeposit: 12000,
      description:
        "Bright 3-seater sharing suite overlooking the courtyard greenery, with three full beds, personal storage, and ceiling fans + AC.",
      amenities: ["Attached Washroom", "AC", "Personal Lockers", "Courtyard View"],
      image:
        "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=80",
      status: "occupied",
    },
    {
      pgId: indiranagarPG._id,
      roomNumber: "A-101",
      title: "Orchid Private Single",
      roomType: "1 Seater",
      capacity: 1,
      monthlyRate: 17500,
      securityDeposit: 20000,
      description:
        "Quiet 1-seater private suite with plush bedding, warm lighting, mini-fridge, and a private sunlit sit-out.",
      amenities: ["Attached Washroom", "AC", "Mini Fridge", "Study Desk", "Sit-out"],
      image:
        "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1000&q=82",
      status: "vacant",
    },
    {
      pgId: indiranagarPG._id,
      roomNumber: "A-202",
      title: "Terrace Twin Sharing",
      roomType: "2 Seater",
      capacity: 2,
      monthlyRate: 11200,
      securityDeposit: 15000,
      description:
        "Well-ventilated 2-seater room on the second floor with twin beds, dual workstations, and high-speed WiFi router.",
      amenities: ["Attached Washroom", "AC", "Dual Workstations", "Balcony"],
      image:
        "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=82",
      status: "vacant",
    },
    {
      pgId: indiranagarPG._id,
      roomNumber: "A-301",
      title: "Signature Three Seater",
      roomType: "3 Seater",
      capacity: 3,
      monthlyRate: 8800,
      securityDeposit: 12000,
      description:
        "Generously proportioned 3-seater room with separate storage units, bright study corner, and attached bath.",
      amenities: ["Attached Washroom", "AC", "3 Wardrobes", "Housekeeping"],
      image:
        "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=82",
      status: "vacant",
    },
  ]);

  console.log("[seed] Seeded 2 PGs and 6 rooms into MongoDB.");
  return true;
}

export async function seedTipTopIfMissing() {
  let orchidsPg = await PG.findOne({
    $or: [{ name: /^orchids?\s*residency$/i }, { name: "Hotel TIP TOP" }],
  });

  if (orchidsPg) {
    if (!orchidsPg.mapUrl) {
      orchidsPg.mapUrl = "https://maps.app.goo.gl/E8k6p5rzZHWC7fEV6";
      await orchidsPg.save();
    }
  } else {
    orchidsPg = await PG.create({
      name: "Orchids Residency",
      location: "Phagwara, Punjab",
      address: "Phagwara, Punjab",
      mapUrl: "https://maps.app.goo.gl/E8k6p5rzZHWC7fEV6",
      description:
        "Orchids Residency by The Tip Top Homes is a popular, welcoming stay in Phagwara known for its smooth check-in/check-out process, flexible policies, and friendly management. Standard Check-In: 02:00 PM · Check-Out: 12:00 PM.",
      genderPreference: "Co-ed",
      amenities: [
        "Flat-Screen TV",
        "Mini Fridge",
        "RO Drinking Water",
        "Attached Washroom",
        "Wardrobe",
        "Flexible Check-In (2:00 PM)",
      ],
      image: "/rooms/tip-top-bedroom.jpg",
      contactPhone: "",
      contactEmail: "",
      isActive: true,
    });
  }

  const existingRooms = await Room.find({ pgId: orchidsPg._id }).select("roomNumber").lean();
  const existingNumbers = new Set(existingRooms.map((r) => r.roomNumber));
  let remaining = Math.max(0, 10 - existingRooms.length);

  const roomsToInsert = [];
  for (let i = 1; i <= 20 && remaining > 0; i++) {
    const roomNumber = String(100 + i);
    if (existingNumbers.has(roomNumber)) continue;
    existingNumbers.add(roomNumber);
    remaining--;
    roomsToInsert.push({
      pgId: orchidsPg._id,
      roomNumber,
      title: "Deluxe Double Bed Room",
      roomType: "2 Seater",
      capacity: 2,
      monthlyRate: 6000,
      originalRate: 7000,
      securityDeposit: 5000,
      description:
        "Bright, comfortable 2-seater room featuring a spacious double bed, large wardrobe, flat-screen TV, mini-fridge, RO water purifier, sink counter, study table, and clean attached washroom.",
      amenities: [
        "Double Bed",
        "Attached Washroom",
        "TV",
        "Mini Fridge",
        "RO Water Purifier",
        "Wardrobe",
        "Study Table",
      ],
      image: "/rooms/tip-top-bedroom.jpg",
      images: [
        "/rooms/tip-top-bedroom.jpg",
        "/rooms/tip-top-lounge.jpg",
        "/rooms/tip-top-washroom.jpg",
      ],
      status: "vacant",
    });
  }

  if (roomsToInsert.length > 0) {
    await Room.insertMany(roomsToInsert);
    console.log(`[seed] Added ${roomsToInsert.length} room(s) to Orchids Residency (Phagwara).`);
  }

  await Room.updateMany(
    { pgId: orchidsPg._id, monthlyRate: 8500 },
    { $set: { monthlyRate: 6000, originalRate: 7000 } }
  );

  await Room.updateMany(
    {
      pgId: orchidsPg._id,
      monthlyRate: 6000,
      $or: [{ originalRate: { $exists: false } }, { originalRate: 0 }],
    },
    { $set: { originalRate: 7000 } }
  );

  return roomsToInsert.length > 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  connectDB()
    .then(async () => {
      await seedIfEmpty();
      await seedTipTopIfMissing();
      await disconnectDB();
      process.exit(0);
    })
    .catch((err) => {
      console.error("[seed] Failed:", err);
      process.exit(1);
    });
}

