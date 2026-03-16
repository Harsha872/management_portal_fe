import User    from "../models/user.js";
import Team    from "../models/team.js";
import Sprint  from "../models/sprint.js";
import Task    from "../models/task.js";
import Leave   from "../models/leave.js";
import Ticket  from "../models/ticket.js";
import WorkLog from "../models/workLog.js";
import bcrypt  from "bcryptjs";

export const getAllEmployees = async (req, res) => {
  try {
    const employees = await User.find({ role: { $in: ["EMPLOYEE","TEAM_LEAD"] } })
      .select("-password").sort({ createdAt: -1 });
    res.json(employees);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const addEmployee = async (req, res) => {
  const { fullName, username, password, email, phone, department, jobTitle, role } = req.body;
  try {
    const exists = await User.findOne({ username });
    if (exists) return res.status(400).json({ message: "Username already taken" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const employee = await User.create({
      fullName,
      username,
      password:           hashedPassword,
      email:              email      || "",
      phone:              phone      || "",
      department:         department || "",
      jobTitle:           jobTitle   || "",
      role:               role === "TEAM_LEAD" ? "TEAM_LEAD" : "EMPLOYEE",
      status:             "ACTIVE",
      mustChangePassword: true,  // admin-generated password; must change on first login
    });

    const { password: _pw, ...employeeData } = employee.toObject();
    res.json({ message: "Employee added successfully", employee: employeeData });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const updateEmployee = async (req, res) => {
  const { id } = req.params;
  const { fullName, email, phone, department, jobTitle, status, role } = req.body;
  try {
    const employee = await User.findByIdAndUpdate(
      id,
      { fullName, email, phone, department, jobTitle, status, ...(role ? { role } : {}) },
      { new: true }
    ).select("-password");
    if (!employee) return res.status(404).json({ message: "Employee not found" });
    res.json({ message: "Employee updated successfully", employee });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const resetEmployeePassword = async (req, res) => {
  const { id } = req.params;
  const { newPassword } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    // Reset mustChangePassword = true so employee is forced to change again
    await User.findByIdAndUpdate(id, {
      password:           hashedPassword,
      mustChangePassword: true,
    });
    res.json({ message: "Password reset successfully. Employee will be prompted to change it on next login." });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const toggleEmployeeStatus = async (req, res) => {
  const { id } = req.params;
  try {
    const employee = await User.findById(id);
    if (!employee) return res.status(404).json({ message: "Employee not found" });
    employee.status = employee.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    await employee.save();
    res.json({
      message: `Employee ${employee.status === "ACTIVE" ? "activated" : "deactivated"} successfully`,
      status: employee.status,
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const deleteEmployee = async (req, res) => {
  const { id } = req.params;
  try {
    const employee = await User.findById(id);
    if (!employee) return res.status(404).json({ message: "Employee not found" });
    if (employee.role === "ADMIN") return res.status(403).json({ message: "Cannot delete admin accounts" });
    await User.findByIdAndDelete(id);
    res.json({ message: "Employee deleted successfully" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const [
      totalEmployees, activeEmployees, inactiveEmployees,
      totalTeams, totalSprints, activeSprints,
      totalTasks, overdueTasks,
      pendingLeaves, approvedLeaves,
      openTickets, totalLogs,
      onlineUsers,
    ] = await Promise.all([
      User.countDocuments({ role: { $in: ["EMPLOYEE","TEAM_LEAD"] } }),
      User.countDocuments({ role: { $in: ["EMPLOYEE","TEAM_LEAD"] }, status: "ACTIVE" }),
      User.countDocuments({ role: { $in: ["EMPLOYEE","TEAM_LEAD"] }, status: "INACTIVE" }),
      Team.countDocuments({}),
      Sprint.countDocuments({}),
      Sprint.countDocuments({ status: "Active" }),
      Task.countDocuments({}),
      Task.countDocuments({ status: { $ne: "Completed" }, deadline: { $lt: now } }),
      Leave.countDocuments({ status: "Pending" }),
      Leave.countDocuments({ status: "Approved" }),
      Ticket.countDocuments({ status: "Open" }),
      WorkLog.countDocuments({}),
      User.countDocuments({ isOnline: true }),
    ]);

    res.json({
      totalEmployees, activeEmployees, inactiveEmployees,
      totalTeams, totalSprints, activeSprints,
      totalTasks, overdueTasks,
      pendingLeaves, approvedLeaves,
      openTickets, totalLogs,
      onlineUsers,
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const getEmployeeWorkStats = async (req, res) => {
  try {
    const employees = await User.find({ role: { $in: ["EMPLOYEE","TEAM_LEAD"] }, status: "ACTIVE" })
      .select("_id fullName department jobTitle role");

    const [taskStats, logStats] = await Promise.all([
      Task.aggregate([
        { $group: {
          _id:             "$assignedTo",
          totalTasks:      { $sum: 1 },
          completedTasks:  { $sum: { $cond: [{ $eq: ["$status","Completed"] }, 1, 0] } },
          inProgressTasks: { $sum: { $cond: [{ $eq: ["$status","In Progress"] }, 1, 0] } },
          allocatedHours:  { $sum: { $ifNull: ["$allocatedHours", 0] } },
          overdueTasks:    { $sum: { $cond: [{ $and: [
            { $ne: ["$status","Completed"] },
            { $lt: ["$deadline", new Date()] },
            { $ne: ["$deadline", null] },
          ]}, 1, 0] }},
        }},
      ]),
      WorkLog.aggregate([
        { $group: { _id: "$user", loggedHours: { $sum: "$hours" } } },
      ]),
    ]);

    const taskMap = {};
    taskStats.forEach(t => { if (t._id) taskMap[String(t._id)] = t; });
    const logMap = {};
    logStats.forEach(l => { if (l._id) logMap[String(l._id)] = l.loggedHours; });

    const result = employees.map(emp => {
      const t      = taskMap[String(emp._id)] || { totalTasks:0, completedTasks:0, inProgressTasks:0, allocatedHours:0, overdueTasks:0 };
      const logged = logMap[String(emp._id)] || 0;
      const pct    = t.totalTasks > 0 ? Math.round((t.completedTasks / t.totalTasks) * 100) : 0;
      const workPct = t.allocatedHours > 0 ? Math.min(100, Math.round((logged / t.allocatedHours) * 100)) : 0;
      return {
        _id:            emp._id,
        fullName:       emp.fullName,
        department:     emp.department,
        jobTitle:       emp.jobTitle,
        role:           emp.role,
        totalTasks:     t.totalTasks,
        completedTasks: t.completedTasks,
        inProgressTasks:t.inProgressTasks,
        overdueTasks:   t.overdueTasks,
        allocatedHours: t.allocatedHours,
        loggedHours:    logged,
        completionPct:  pct,
        workPct,
      };
    });

    res.json(result);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// Get all team leads
export const getTeamLeads = async (req, res) => {
  try {
    const leads = await User.find({ role: "TEAM_LEAD" }).select("-password").populate("teamLead");
    res.json(leads);
  } catch (err) { res.status(500).json({ message: err.message }); }
};
