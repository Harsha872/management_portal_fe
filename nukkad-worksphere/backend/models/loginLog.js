import mongoose from "mongoose";

const loginLogSchema = new mongoose.Schema({
  userId:      { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  loginTime:   { type: Date, default: Date.now },
  logoutTime:  { type: Date, default: null },
  ipAddress:   String,
  device:      String,
});

export default mongoose.model("LoginLog", loginLogSchema);
