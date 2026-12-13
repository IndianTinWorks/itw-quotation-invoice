
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

async function main() {
  const { connectDB } = await import("../lib/db");
  const User = (await import("../models/User")).default;
  const bcrypt = (await import("bcryptjs")).default;
  const mongoose = (await import("mongoose")).default;

  const email = process.env.ADMIN_EMAIL?.toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || "ITW Administrator";

  if (!email || !password || password.length < 12) {
    throw new Error("Set ADMIN_EMAIL and a password of at least 12 characters.");
  }

  await connectDB();

  const existing = await User.findOne({ email });

  if (existing) {
    console.log("Admin account already exists. No changes made.");
    return;
  }

  await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: "admin",
  });

  console.log("Admin account created successfully.");
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error("Admin creation failed:", error.message);
  process.exitCode = 1;
});
