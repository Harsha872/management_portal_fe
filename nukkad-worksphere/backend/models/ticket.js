import mongoose from "mongoose";

const replySchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text:   { type: String, required: true },
}, { timestamps: true });

const ticketSchema = new mongoose.Schema({
  ticketNumber: { type: String, unique: true },          // e.g. NS_1, NS_2 ...
  title:        { type: String, required: true },
  description:  { type: String, required: true },
  priority:     { type: String, enum: ["High","Medium","Low"], default: "Medium" },
  status:       { type: String, enum: ["Open","In Progress","Resolved","Closed"], default: "Open" },
  raisedBy:     { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  assignedTo:   { type: mongoose.Schema.Types.ObjectId, ref: "User" },  // employee the ticket is assigned to
  replies:      [replySchema],
}, { timestamps: true });

// Auto-generate ticketNumber before saving
ticketSchema.pre("save", async function (next) {
  if (!this.ticketNumber) {
    const count = await mongoose.model("Ticket").countDocuments();
    this.ticketNumber = `NS_${count + 1}`;
  }
  next();
});

export default mongoose.model("Ticket", ticketSchema);
