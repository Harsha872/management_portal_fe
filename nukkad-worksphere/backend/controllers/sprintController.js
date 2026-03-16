import Sprint from "../models/sprint.js";
import Task   from "../models/task.js";

export const getSprints = async (req, res) => {
  try {
    const sprints = await Sprint.find()
      .populate("createdBy", "fullName username")
      .sort({ createdAt: -1 });
    // attach task counts
    const result = await Promise.all(sprints.map(async (s) => {
      const tasks      = await Task.find({ sprint: s._id });
      const completed  = tasks.filter(t => t.status === "Completed").length;
      return { ...s.toObject(), taskCount: tasks.length, completedTasks: completed };
    }));
    res.json(result);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const createSprint = async (req, res) => {
  try {
    const sprint = await Sprint.create({ ...req.body, createdBy: req.user._id });
    await sprint.populate("createdBy", "fullName username");
    res.json(sprint);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const updateSprint = async (req, res) => {
  try {
    const sprint = await Sprint.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate("createdBy", "fullName username");
    if (!sprint) return res.status(404).json({ message: "Sprint not found" });
    res.json(sprint);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const deleteSprint = async (req, res) => {
  try {
    await Sprint.findByIdAndDelete(req.params.id);
    await Task.deleteMany({ sprint: req.params.id });
    res.json({ message: "Sprint deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
