import mongoose from "mongoose";

let memoryServer = null;

export async function connectDB() {
  const explicitUri = process.env.MONGODB_URI?.trim();

  if (explicitUri) {
    await mongoose.connect(explicitUri);
    console.log(`[db] Connected to MongoDB at ${explicitUri}`);
    return { mode: "external", uri: explicitUri };
  }

  const localUri = "mongodb://127.0.0.1:27017/orchids_residency";
  try {
    await mongoose.connect(localUri, { serverSelectionTimeoutMS: 2500 });
    console.log(`[db] Connected to local MongoDB at ${localUri}`);
    return { mode: "local", uri: localUri };
  } catch (localError) {
    if (process.env.NODE_ENV === "production") {
      throw localError;
    }

    console.warn(
      "[db] Local MongoDB not reachable on 127.0.0.1:27017. Starting in-memory MongoDB for development..."
    );
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    const memoryUri = memoryServer.getUri();
    await mongoose.connect(memoryUri);
    console.log(`[db] Connected to in-memory MongoDB (${memoryUri})`);
    return { mode: "memory", uri: memoryUri };
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

