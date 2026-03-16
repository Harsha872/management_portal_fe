import Task    from "../models/task.js";
import Ticket  from "../models/ticket.js";
import WorkLog from "../models/workLog.js";
import { createNotification } from "./notificationController.js";

const populate = (q) => q
  .populate("assignedTo", "fullName username department jobTitle")
  .populate("createdBy",  "fullName username")
  .populate("sprint",     "name status product")
  .populate("team",       "name color")
  .populate("ticket",     "ticketNumber title status")
  .populate("comments.author",       "fullName username role")
  .populate("history.changedBy",     "fullName username");

export const getTasks = async (req, res) => {
  try {
    const filter = {};
    if (req.user.role === "EMPLOYEE") filter.assignedTo = req.user._id;
    // TEAM_LEAD sees tasks for their team members
    if (req.user.role === "TEAM_LEAD") {
      const { Team } = await import("../models/team.js");
      const team = await Team.findOne({ lead: req.user._id });
      if (team) filter.team = team._id;
    }
    if (req.query.sprint) filter.sprint = req.query.sprint;
    if (req.query.team)   filter.team   = req.query.team;
    if (req.query.assignedTo) filter.assignedTo = req.query.assignedTo;

    const tasks = await populate(Task.find(filter)).sort({ createdAt: -1 });

    // Attach loggedHours from WorkLog
    const taskIds = tasks.map(t => t._id);
    const logs = await WorkLog.aggregate([
      { $match: { task: { $in: taskIds } } },
      { $group: { _id: "$task", logged: { $sum: "$hours" } } },
    ]);
    const logMap = {};
    logs.forEach(l => { logMap[String(l._id)] = l.logged; });

    const result = tasks.map(t => {
      const obj = t.toObject();
      obj.loggedHours = logMap[String(t._id)] || obj.loggedHours || 0;
      return obj;
    });

    res.json(result);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const createTask = async (req, res) => {
  try {
    let ticketNumber = req.body.ticketNumber || "";

    // If a ticket ID is provided, fetch its ticket number
    if (req.body.ticket) {
      const t = await Ticket.findById(req.body.ticket).select("ticketNumber");
      if (t) ticketNumber = t.ticketNumber;
    }

    const task = await Task.create({
      ...req.body,
      ticketNumber,
      createdBy: req.user._id,
      history: [{
        changedBy:    req.user._id,
        field:        "status",
        from:         "",
        to:           "To Do",
        ticketNumber,
      }],
    });

    const populated = await populate(Task.findById(task._id));
    if (populated.assignedTo && String(populated.assignedTo._id) !== String(req.user._id)) {
      await createNotification({
        recipient: populated.assignedTo._id, type: "task_assigned",
        title: "New Task Assigned",
        body:  `You have been assigned: "${task.title}"${ticketNumber ? ` (${ticketNumber})` : ""}`,
        link:  "/employee/tasks", createdBy: req.user._id,
      });
    }
    res.json(populated);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const updateTask = async (req, res) => {
  try {
    const before = await Task.findById(req.params.id);
    if (!before) return res.status(404).json({ message: "Task not found" });

    let ticketNumber = req.body.ticketNumber || before.ticketNumber || "";
    if (req.body.ticket && req.body.ticket !== String(before.ticket)) {
      const t = await Ticket.findById(req.body.ticket).select("ticketNumber");
      if (t) ticketNumber = t.ticketNumber;
    }

    const historyEntries = [];
    if (req.body.status && req.body.status !== before.status) {
      historyEntries.push({
        changedBy:    req.user._id,
        field:        "status",
        from:         before.status,
        to:           req.body.status,
        ticketNumber: ticketNumber || before.ticketNumber || "",
      });
    }

    const task = await populate(
      Task.findByIdAndUpdate(
        req.params.id,
        {
          ...req.body,
          ticketNumber,
          ...(historyEntries.length ? { $push: { history: { $each: historyEntries } } } : {}),
        },
        { new: true }
      )
    );

    if (req.body.status && req.body.status !== before.status) {
      if (req.user.role === "EMPLOYEE" && task.createdBy) {
        await createNotification({
          recipient: task.createdBy._id, type: "task_updated",
          title: "Task Status Updated",
          body:  `"${task.title}" marked as ${req.body.status} by ${task.assignedTo?.fullName || "employee"}`,
          link:  "/admin/tasks", createdBy: req.user._id,
        });
      }
      if (req.user.role === "ADMIN" && task.assignedTo && String(task.assignedTo._id) !== String(req.user._id)) {
        await createNotification({
          recipient: task.assignedTo._id, type: "task_updated",
          title: "Task Updated",
          body:  `Your task "${task.title}" has been updated`,
          link:  "/employee/tasks", createdBy: req.user._id,
        });
      }
    }
    res.json(task);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const addTaskComment = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    task.comments.push({ author: req.user._id, text: req.body.text });
    await task.save();
    const populated = await populate(Task.findById(task._id));
    const notifyId = req.user.role === "ADMIN"
      ? (task.assignedTo && String(task.assignedTo) !== String(req.user._id) ? task.assignedTo : null)
      : task.createdBy;
    if (notifyId && String(notifyId) !== String(req.user._id)) {
      await createNotification({
        recipient: notifyId, type: "task_updated",
        title: "New comment on task",
        body:  `${req.user.username} commented on "${task.title}"`,
        link:  req.user.role === "ADMIN" ? "/employee/tasks" : "/admin/tasks",
        createdBy: req.user._id,
      });
    }
    res.json(populated);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const deleteTask = async (req, res) => {
  try {
    await Task.findByIdAndDelete(req.params.id);
    res.json({ message: "Task deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
