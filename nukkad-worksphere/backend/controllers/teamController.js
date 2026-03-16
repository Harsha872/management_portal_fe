import Team    from "../models/team.js";
import User    from "../models/user.js";
import Task    from "../models/task.js";
import WorkLog from "../models/workLog.js";
import { PREDEFINED_TEAMS } from "../models/team.js";

// Seed predefined teams if they don't exist (call once on startup or via admin)
export const seedPredefinedTeams = async (adminId) => {
  let resolvedId = adminId;
  if (!resolvedId) {
    const admin = await User.findOne({ role: "ADMIN" });
    if (!admin) return; // no admin yet, skip silently
    resolvedId = admin._id;
  }
  const colors = ["#3b82f6","#8b5cf6","#10b981","#f59e0b","#ef4444","#06b6d4","#ec4899","#84cc16","#f97316","#6366f1"];
  for (let i = 0; i < PREDEFINED_TEAMS.length; i++) {
    const name = PREDEFINED_TEAMS[i];
    const exists = await Team.findOne({ name });
    if (!exists) {
      await Team.create({ name, isPredefined: true, color: colors[i % colors.length], createdBy: resolvedId, members: [] });
    }
  }
};

const withStats = async (teams) => {
  const teamIds = teams.map(t => t._id);
  const [taskStats, logStats] = await Promise.all([
    Task.aggregate([
      { $match: { team: { $in: teamIds } } },
      { $group: {
        _id:            "$team",
        taskCount:      { $sum: 1 },
        completedTasks: { $sum: { $cond: [{ $eq: ["$status","Completed"] }, 1, 0] } },
      }},
    ]),
    WorkLog.aggregate([
      { $match: { team: { $in: teamIds } } },
      { $group: { _id: "$team", totalHours: { $sum: "$hours" } } },
    ]),
  ]);
  const tm = {}; taskStats.forEach(x => { tm[x._id] = x; });
  const lm = {}; logStats.forEach(x => { lm[x._id] = x.totalHours; });
  return teams.map(t => {
    const ts = tm[t._id] || { taskCount: 0, completedTasks: 0 };
    return {
      ...t.toObject(),
      taskCount:      ts.taskCount,
      completedTasks: ts.completedTasks,
      totalHours:     lm[t._id] || 0,
      completionRate: ts.taskCount > 0 ? Math.round((ts.completedTasks / ts.taskCount) * 100) : 0,
    };
  });
};

export const getTeams = async (req, res) => {
  try {
    let filter = {};
    // Team leads only see their own team
    if (req.user.role === "TEAM_LEAD") {
      const myTeam = await Team.findOne({ lead: req.user._id });
      if (myTeam) filter._id = myTeam._id;
      else return res.json([]);
    }
    const teams = await Team.find(filter)
      .populate("lead", "fullName username email")
      .populate("members", "fullName username department jobTitle status isOnline")
      .sort({ isPredefined: -1, name: 1 });
    res.json(await withStats(teams));
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const createTeam = async (req, res) => {
  try {
    const team = await Team.create({ ...req.body, createdBy: req.user._id });
    await team.populate("lead",    "fullName username email");
    await team.populate("members", "fullName username department jobTitle status isOnline");
    res.json({ ...team.toObject(), taskCount:0, completedTasks:0, totalHours:0, completionRate:0 });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const updateTeam = async (req, res) => {
  try {
    const { lead, ...rest } = req.body;

    // If a lead is being assigned, update the User's role to TEAM_LEAD
    const team = await Team.findById(req.params.id);
    if (lead && lead !== String(team.lead)) {
      // Demote old lead if exists and different
      if (team.lead && String(team.lead) !== lead) {
        const oldLead = await User.findById(team.lead);
        if (oldLead && oldLead.role === "TEAM_LEAD") {
          // Check if they lead any other team
          const otherTeam = await Team.findOne({ lead: team.lead, _id: { $ne: team._id } });
          if (!otherTeam) await User.findByIdAndUpdate(team.lead, { role: "EMPLOYEE" });
        }
      }
      // Promote new lead
      await User.findByIdAndUpdate(lead, { role: "TEAM_LEAD" });
    }

    const updated = await Team.findByIdAndUpdate(
      req.params.id, { ...rest, ...(lead !== undefined ? { lead } : {}) }, { new: true }
    )
      .populate("lead",    "fullName username email")
      .populate("members", "fullName username department jobTitle status isOnline");

    if (!updated) return res.status(404).json({ message: "Team not found" });
    const [withStat] = await withStats([updated]);
    res.json(withStat);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const deleteTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ message: "Team not found" });
    if (team.isPredefined) return res.status(400).json({ message: "Predefined teams cannot be deleted" });
    await Team.findByIdAndDelete(req.params.id);
    res.json({ message: "Team deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const addMember = async (req, res) => {
  try {
    const { userId } = req.body;
    const team = await Team.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { members: userId } },
      { new: true }
    ).populate("lead", "fullName username email").populate("members", "fullName username department jobTitle status isOnline");
    if (!team) return res.status(404).json({ message: "Team not found" });
    const [withStat] = await withStats([team]);
    res.json(withStat);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const removeMember = async (req, res) => {
  try {
    const team = await Team.findByIdAndUpdate(
      req.params.id,
      { $pull: { members: req.params.userId } },
      { new: true }
    ).populate("lead", "fullName username email").populate("members", "fullName username department jobTitle status isOnline");
    if (!team) return res.status(404).json({ message: "Team not found" });
    const [withStat] = await withStats([team]);
    res.json(withStat);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// Team lead dashboard data
export const getTeamLeadDashboard = async (req, res) => {
  try {
    const team = await Team.findOne({ lead: req.user._id })
      .populate("members", "fullName username department jobTitle status isOnline");
    if (!team) return res.status(404).json({ message: "No team assigned" });

    const memberIds = team.members.map(m => m._id);
    const now = new Date();
    const [taskStats, logStats] = await Promise.all([
      Task.aggregate([
        { $match: { assignedTo: { $in: memberIds } } },
        { $group: {
          _id:             "$assignedTo",
          totalTasks:      { $sum: 1 },
          completedTasks:  { $sum: { $cond: [{ $eq: ["$status","Completed"] }, 1, 0] } },
          inProgressTasks: { $sum: { $cond: [{ $eq: ["$status","In Progress"] }, 1, 0] } },
          overdueTasks:    { $sum: { $cond: [{ $and: [
            { $ne: ["$status","Completed"] }, { $lt: ["$deadline", now] }, { $ne: ["$deadline", null] },
          ]}, 1, 0] }},
          allocatedHours:  { $sum: { $ifNull: ["$allocatedHours", 0] } },
        }},
      ]),
      WorkLog.aggregate([
        { $match: { user: { $in: memberIds } } },
        { $group: { _id: "$user", loggedHours: { $sum: "$hours" } } },
      ]),
    ]);

    const tm = {}; taskStats.forEach(x => { tm[String(x._id)] = x; });
    const lm = {}; logStats.forEach(x => { lm[String(x._id)] = x.loggedHours; });

    const membersWithStats = team.members.map(m => ({
      _id:            m._id,
      fullName:       m.fullName,
      username:       m.username,
      department:     m.department,
      jobTitle:       m.jobTitle,
      status:         m.status,
      isOnline:       m.isOnline,
      ...(tm[String(m._id)] || { totalTasks:0, completedTasks:0, inProgressTasks:0, overdueTasks:0, allocatedHours:0 }),
      loggedHours:    lm[String(m._id)] || 0,
      completionPct:  tm[String(m._id)]?.totalTasks > 0
        ? Math.round((tm[String(m._id)].completedTasks / tm[String(m._id)].totalTasks) * 100)
        : 0,
    }));

    res.json({ team: { _id: team._id, name: team.name, color: team.color }, members: membersWithStats });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
