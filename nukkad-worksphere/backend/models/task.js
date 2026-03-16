import mongoose from "mongoose";

const taskCommentSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text:   { type: String, required: true },
}, { timestamps: true });

const taskHistorySchema = new mongoose.Schema({
  changedBy:    { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  field:        { type: String },
  from:         { type: String },
  to:           { type: String },
  ticketNumber: { type: String },  // snapshot of ticket number at the time of change
}, { timestamps: true });

const taskSchema = new mongoose.Schema({
  title:          { type: String, required: true },
  description:    { type: String, default: "" },
  sprint:         { type: mongoose.Schema.Types.ObjectId, ref: "Sprint" },
  team:           { type: mongoose.Schema.Types.ObjectId, ref: "Team" },
  assignedTo:     { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  createdBy:      { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  ticket:         { type: mongoose.Schema.Types.ObjectId, ref: "Ticket" },   // linked ticket
  ticketNumber:   { type: String, default: "" },                              // denormalized e.g. NS_1
  priority:       { type: String, enum: ["High","Medium","Low"], default: "Medium" },
  status:         { type: String, enum: ["To Do","In Progress","Completed"], default: "To Do" },
  deadline:       { type: Date },
  allocatedHours: { type: Number, default: 0 },
  loggedHours:    { type: Number, default: 0 },
  comments:       [taskCommentSchema],
  history:        [taskHistorySchema],
}, { timestamps: true });

export default mongoose.model("Task", taskSchema);
