import Notification from "../models/notification.js";

// Internal helper — call this from other controllers to create notifications
export const createNotification = async ({ recipient, type, title, body, link = "", createdBy = null }) => {
  try {
    await Notification.create({ recipient, type, title, body, link, createdBy });
  } catch (err) {
    console.error("Notification create error:", err.message);
  }
};

export const getNotifications = async (req, res) => {
  try {
    const notes = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(notes);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const getUnreadNotifCount = async (req, res) => {
  try {
    const count = await Notification.countDocuments({ recipient: req.user._id, read: false });
    res.json({ count });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const markRead = async (req, res) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { read: true }
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const markAllRead = async (req, res) => {
  try {
    await Notification.updateMany({ recipient: req.user._id, read: false }, { read: true });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
