import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import authRoutes    from "./routes/auth.js";
import adminRoutes   from "./routes/admin.js";
import featureRoutes from "./routes/features.js";

dotenv.config();

const app = express();

app.use(cors({
  origin: ["http://localhost:5173","http://localhost:5174","http://localhost:5175","http://localhost:3000","http://127.0.0.1:5173"],
  methods: ["GET","POST","PUT","DELETE","OPTIONS"],
  allowedHeaders: ["Content-Type","Authorization"],
  credentials: true,
}));

app.use(express.json());

connectDB().then(async () => {
  try {
    const { default: User } = await import("./models/user.js");
    const admin = await User.findOne({ role: "ADMIN" });
    const { seedPredefinedTeams } = await import("./controllers/teamController.js");
    await seedPredefinedTeams(admin ? admin._id : null);
    console.log("✅ Predefined teams seeded");
  } catch (e) {
    console.warn("Seed warning:", e.message);
  }
});

app.use("/api/auth",  authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api",       featureRoutes);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));

process.on("unhandledRejection", (err) => console.error("Unhandled:", err.message));