import mongoose from "mongoose";

const commentSchema = new mongoose.Schema({
  author:  { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text:    { type: String, required: true },
}, { timestamps: true });

const workLogSchema = new mongoose.Schema({
  user:        { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  task:        { type: String, required: true },
  logType:     { type: String, default: "Development" },
  date:        { type: Date, default: Date.now },
  startTime:   { type: String, required: true },
  endTime:     { type: String, required: true },
  hours:       { type: Number, required: true },
  description: { type: String, default: "" },
  comments:    [commentSchema],
}, { timestamps: true });

export default mongoose.model("WorkLog", workLogSchema);
