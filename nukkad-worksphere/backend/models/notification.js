import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  recipient:  { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  type:       { type: String, enum: ["task_assigned","task_updated","task_completed","leave_approved","leave_rejected","leave_request","ticket_reply","message"], required: true },
  title:      { type: String, required: true },
  body:       { type: String, required: true },
  link:       { type: String, default: "" },          // e.g. "/employee/tasks"
  read:       { type: Boolean, default: false },
  createdBy:  { type: mongoose.Schema.Types.ObjectId, ref: "User" },
}, { timestamps: true });

export default mongoose.model("Notification", notificationSchema);
