import Ticket from "../models/ticket.js";
import Task   from "../models/task.js";
import User   from "../models/user.js";
import { createNotification } from "./notificationController.js";

const populateTicket = (q) => q
  .populate("raisedBy",       "fullName username")
  .populate("assignedTo",     "fullName username department")
  .populate("replies.author", "fullName username role");

export const getTickets = async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === "EMPLOYEE") {
      // Employee sees their own raised tickets + tickets assigned to them
      filter = { $or: [{ raisedBy: req.user._id }, { assignedTo: req.user._id }] };
    } else if (req.user.role === "TEAM_LEAD") {
      // Team lead sees tickets for their team
      const { Team } = await import("../models/team.js");
      const team = await Team.findOne({ lead: req.user._id });
      if (team) {
        filter = { assignedTo: { $in: team.members } };
      }
    }
    const tickets = await populateTicket(Ticket.find(filter)).sort({ createdAt: -1 });
    res.json(tickets);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const createTicket = async (req, res) => {
  try {
    const ticket = await Ticket.create({ ...req.body, raisedBy: req.user._id });
    await ticket.populate("raisedBy", "fullName username");

    // Notify all admins
    const admins = await User.find({ role: "ADMIN" }).select("_id");
    for (const admin of admins) {
      await createNotification({
        recipient: admin._id,
        type:      "ticket_reply",
        title:     "New Support Ticket",
        body:      `${ticket.raisedBy.fullName} raised: "${ticket.title}" (${ticket.ticketNumber})`,
        link:      "/admin/tickets",
        createdBy: req.user._id,
      });
    }
    res.json(ticket);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// Admin assigns a ticket to an employee
export const assignTicket = async (req, res) => {
  try {
    const { assignedTo } = req.body;
    const ticket = await populateTicket(
      Ticket.findByIdAndUpdate(req.params.id, { assignedTo }, { new: true })
    );
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    if (assignedTo) {
      await createNotification({
        recipient: assignedTo,
        type:      "ticket_reply",
        title:     "Ticket Assigned to You",
        body:      `You have been assigned ticket ${ticket.ticketNumber}: "${ticket.title}"`,
        link:      "/employee/tickets",
        createdBy: req.user._id,
      });
    }
    res.json(ticket);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const updateTicketStatus = async (req, res) => {
  try {
    const ticket = await populateTicket(
      Ticket.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true })
    );
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    await createNotification({
      recipient: ticket.raisedBy._id,
      type:      "ticket_reply",
      title:     "Ticket Status Changed",
      body:      `Your ticket ${ticket.ticketNumber} "${ticket.title}" is now ${req.body.status}`,
      link:      "/employee/tickets",
      createdBy: req.user._id,
    });

    res.json(ticket);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const addReply = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    ticket.replies.push({ author: req.user._id, text: req.body.text });
    if (ticket.status === "Open") ticket.status = "In Progress";
    await ticket.save();
    await ticket.populate("raisedBy",       "fullName username");
    await ticket.populate("assignedTo",     "fullName username");
    await ticket.populate("replies.author", "fullName username role");

    const notifyId = String(ticket.raisedBy._id) === String(req.user._id)
      ? null
      : ticket.raisedBy._id;

    if (notifyId) {
      await createNotification({
        recipient: notifyId,
        type:      "ticket_reply",
        title:     "New Reply on Ticket",
        body:      `${req.user.role === "ADMIN" ? "Admin" : "Team"} replied on ${ticket.ticketNumber}: "${ticket.title}"`,
        link:      "/employee/tickets",
        createdBy: req.user._id,
      });
    } else {
      const admins = await User.find({ role: "ADMIN" }).select("_id");
      for (const admin of admins) {
        if (String(admin._id) !== String(req.user._id)) {
          await createNotification({
            recipient: admin._id,
            type:      "ticket_reply",
            title:     "Employee Replied on Ticket",
            body:      `${ticket.raisedBy.fullName} replied on ${ticket.ticketNumber}: "${ticket.title}"`,
            link:      "/admin/tickets",
            createdBy: req.user._id,
          });
        }
      }
    }

    res.json(ticket);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// Get tasks linked to a specific ticket (by ticketNumber)
export const getTicketTasks = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id).select("ticketNumber");
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    const tasks = await Task.find({ ticketNumber: ticket.ticketNumber })
      .populate("assignedTo", "fullName username")
      .populate("sprint", "name")
      .sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) { res.status(500).json({ message: err.message }); }
};

export const deleteTicket = async (req, res) => {
  try {
    await Ticket.findByIdAndDelete(req.params.id);
    res.json({ message: "Ticket deleted" });
  } catch (err) { res.status(500).json({ message: err.message }); }
};
