import WorkLog from "../models/workLog.js";

export const getLogs = async (req, res) => {
  try {
    const filter = req.user.role === "EMPLOYEE" ? { user: req.user._id } : {};
    const logs = await WorkLog.find(filter)
      .populate("user", "fullName username")
      .populate("comments.author", "fullName username role")
      .sort({ date: -1, createdAt: -1 });
    res.json(logs);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const createLog = async (req, res) => {
  try {
    const log = await WorkLog.create({ ...req.body, user: req.user._id });
    await log.populate("user", "fullName username");
    res.json(log);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const updateLog = async (req, res) => {
  try {
    const log = await WorkLog.findById(req.params.id);
    if (!log) return res.status(404).json({ message: "Log not found" });
    if (String(log.user) !== String(req.user._id) && req.user.role !== "ADMIN")
      return res.status(403).json({ message: "Not allowed" });
    const updated = await WorkLog.findByIdAndUpdate(req.params.id, req.body, { new: true })
      .populate("user", "fullName username")
      .populate("comments.author", "fullName username role");
    res.json(updated);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const deleteLog = async (req, res) => {
  try {
    const log = await WorkLog.findById(req.params.id);
    if (!log) return res.status(404).json({ message: "Log not found" });
    if (String(log.user) !== String(req.user._id) && req.user.role !== "ADMIN")
      return res.status(403).json({ message: "Not allowed" });
    await WorkLog.findByIdAndDelete(req.params.id);
    res.json({ message: "Log deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const addComment = async (req, res) => {
  try {
    const log = await WorkLog.findById(req.params.id);
    if (!log) return res.status(404).json({ message: "Log not found" });
    log.comments.push({ author: req.user._id, text: req.body.text });
    await log.save();
    await log.populate("user", "fullName username");
    await log.populate("comments.author", "fullName username role");
    res.json(log);
  } catch (err) { res.status(500).json({ message: err.message }); }
};
