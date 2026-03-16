import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

dotenv.config();

const userSchema = new mongoose.Schema({
  fullName:  { type: String, required: true },
  username:  { type: String, required: true, unique: true },
  password:  { type: String, required: true },
  role:      { type: String, enum: ["ADMIN", "EMPLOYEE"], default: "EMPLOYEE" },
  status:    { type: String, default: "ACTIVE" },
}, { timestamps: true });

const User = mongoose.model("User", userSchema);

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URL);
    console.log("Connected to MongoDB");

    const adminExists = await User.findOne({ role: "ADMIN" });
    if (adminExists) {
      console.log("⚠️  Admin already exists:", adminExists.username);
    } else {
      const hashedPassword = await bcrypt.hash("admin123", 10);
      await User.create({
        fullName: "System Administrator",
        username: "admin",
        password: hashedPassword,
        role: "ADMIN",
        status: "ACTIVE",
      });
      console.log("✅ Admin created successfully!");
      console.log("   Username: admin");
      console.log("   Password: admin123");
      console.log("   ⚠️  Change this password after first login!");
    }

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("Error:", err.message);
    process.exit(1);
  }
};

createAdmin();
