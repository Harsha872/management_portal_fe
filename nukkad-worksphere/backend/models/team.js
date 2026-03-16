import mongoose from "mongoose";

// The 10 standard teams; admins can also add custom teams
export const PREDEFINED_TEAMS = [
  "Dev Team",
  "QA Team",
  "Product Team",
  "Production Support Team",
  "Project Management Team",
  "Support Team",
  "DevOps Team",
  "Sales Team",
  "HR Team",
  "Finance Team",
];

const teamSchema = new mongoose.Schema({
  name:        { type: String, required: true, unique: true },
  description: { type: String, default: "" },
  color:       { type: String, default: "#3b82f6" },
  isPredefined:{ type: Boolean, default: false },  // true = one of the 10 standard teams
  lead:        { type: mongoose.Schema.Types.ObjectId, ref: "User" },   // TEAM_LEAD user
  members:     [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

export default mongoose.model("Team", teamSchema);
