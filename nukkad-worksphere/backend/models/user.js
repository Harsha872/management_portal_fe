import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName:           { type: String, required: true },
    username:           { type: String, required: true, unique: true },
    password:           { type: String, required: true },
    role:               { type: String, enum: ["ADMIN", "EMPLOYEE", "TEAM_LEAD"], default: "EMPLOYEE" },
    status:             { type: String, enum: ["ACTIVE", "INACTIVE"], default: "ACTIVE" },
    isOnline:           { type: Boolean, default: false },
    mustChangePassword: { type: Boolean, default: true },  // admin-set password; force change on first login
    email:              { type: String, default: "" },
    phone:              { type: String, default: "" },
    department:         { type: String, default: "" },
    jobTitle:           { type: String, default: "" },
    address:            { type: String, default: "" },
    joinDate:           { type: Date, default: Date.now },
    teamLead:           { type: mongoose.Schema.Types.ObjectId, ref: "Team" }, // which team this user leads
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
