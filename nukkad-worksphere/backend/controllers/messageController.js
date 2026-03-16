import Message from "../models/message.js";
import { createNotification } from "./notificationController.js";

export const getConversation = async (req, res) => {
  try {
    const otherId  = req.params.userId;
    const messages = await Message.find({
      $or: [
        { from: req.user._id, to: otherId },
        { from: otherId,      to: req.user._id },
      ],
    })
      .populate("from", "fullName username role")
      .populate("to",   "fullName username role")
      .sort({ createdAt: 1 });

    await Message.updateMany(
      { from: otherId, to: req.user._id, read: false },
      { read: true }
    );

    res.json(messages);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const sendMessage = async (req, res) => {
  try {
    const msg = await Message.create({
      from: req.user._id,
      to:   req.body.to,
      text: req.body.text,
    });
    await msg.populate("from", "fullName username role");
    await msg.populate("to",   "fullName username role");

    const link = msg.from.role === "ADMIN" ? "/employee/messages" : "/admin/messages";
    await createNotification({
      recipient: msg.to._id,
      type:      "message",
      title:     `New message from ${msg.from.fullName}`,
      body:      msg.text.length > 80 ? msg.text.slice(0, 80) + "…" : msg.text,
      link,
      createdBy: req.user._id,
    });

    res.json(msg);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const getInbox = async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [{ from: req.user._id }, { to: req.user._id }],
    })
      .populate("from", "fullName username role")
      .populate("to",   "fullName username role")
      .sort({ createdAt: -1 });

    const seen = new Set();
    const conversations = [];
    for (const m of messages) {
      const otherId = String(m.from._id) === String(req.user._id)
        ? String(m.to._id)
        : String(m.from._id);
      if (!seen.has(otherId)) {
        seen.add(otherId);
        const unread = await Message.countDocuments({
          from: otherId, to: req.user._id, read: false,
        });
        const other = String(m.from._id) === String(req.user._id) ? m.to : m.from;
        conversations.push({ person: other, lastMessage: m.text, lastAt: m.createdAt, unread });
      }
    }
    res.json(conversations);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const getUnreadCount = async (req, res) => {
  try {
    const count = await Message.countDocuments({ to: req.user._id, read: false });
    res.json({ count });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
