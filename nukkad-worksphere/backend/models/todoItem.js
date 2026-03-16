import mongoose from "mongoose";

const todoItemSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text:      { type: String, required: true },
  done:      { type: Boolean, default: false },
  priority:  { type: String, enum: ["High","Medium","Low"], default: "Medium" },
  dueDate:   { type: Date },
  doneAt:    { type: Date },
}, { timestamps: true });

export default mongoose.model("TodoItem", todoItemSchema);
