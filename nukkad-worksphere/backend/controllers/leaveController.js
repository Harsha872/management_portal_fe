import Leave from "../models/leave.js";
import User  from "../models/user.js";
import { createNotification } from "./notificationController.js";

export const getLeaves = async (req, res) => {
  try {
    const filter = req.user.role === "EMPLOYEE" ? { employee: req.user._id } : {};
    const leaves = await Leave.find(filter)
      .populate("employee",   "fullName username department")
      .populate("reviewedBy", "fullName username")
      .sort({ createdAt: -1 });
    res.json(leaves);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const createLeave = async (req, res) => {
  try {
    const leave = await Leave.create({ ...req.body, employee: req.user._id });
    await leave.populate("employee", "fullName username department");

    const admins = await User.find({ role: "ADMIN" }).select("_id");
    for (const admin of admins) {
      await createNotification({
        recipient: admin._id,
        type:      "leave_request",
        title:     "New Leave Request",
        body:      `${leave.employee.fullName} requested ${leave.leaveType} for ${leave.days} day(s)`,
        link:      "/admin/leave",
        createdBy: req.user._id,
      });
    }
    res.json(leave);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const reviewLeave = async (req, res) => {
  try {
    const { status, reviewNote } = req.body;
    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      { status, reviewNote: reviewNote || "", reviewedBy: req.user._id, reviewedAt: new Date() },
      { new: true }
    ).populate("employee",   "fullName username department")
     .populate("reviewedBy", "fullName username");
    if (!leave) return res.status(404).json({ message: "Leave not found" });

    const isApproved = status === "Approved";
    await createNotification({
      recipient: leave.employee._id,
      type:      isApproved ? "leave_approved" : "leave_rejected",
      title:     isApproved ? "✅ Leave Approved" : "❌ Leave Rejected",
      body:      `Your ${leave.leaveType} (${leave.days} days) has been ${status.toLowerCase()} by ${leave.reviewedBy.fullName}${reviewNote ? `: "${reviewNote}"` : ""}`,
      link:      "/employee/leave",
      createdBy: req.user._id,
    });

    res.json(leave);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const deleteLeave = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);
    if (!leave) return res.status(404).json({ message: "Leave not found" });
    if (leave.status !== "Pending") return res.status(400).json({ message: "Cannot delete reviewed leave" });
    await Leave.findByIdAndDelete(req.params.id);
    res.json({ message: "Leave deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
