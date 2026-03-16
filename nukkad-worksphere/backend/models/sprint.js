import mongoose from "mongoose";

const sprintSchema = new mongoose.Schema({
  name:        { type: String, required: true },
  description: { type: String, default: "" },
  product:     { type: String, enum: ["Dino", "Retail"], required: true },
  type:        { type: String, enum: ["Feature", "Bug Fix", "Improvement"], default: "Feature" },
  // Note: "Customer Issues" are handled via Tickets, NOT sprints
  status:      { type: String, enum: ["Planning","Active","Completed"], default: "Planning" },
  startDate:   { type: Date },
  endDate:     { type: Date },
  createdBy:   { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

export default mongoose.model("Sprint", sprintSchema);
