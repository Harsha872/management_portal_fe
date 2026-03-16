import express from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import { getSprints, createSprint, updateSprint, deleteSprint }                       from "../controllers/sprintController.js";
import { getTasks, createTask, updateTask, deleteTask, addTaskComment }                from "../controllers/taskController.js";
import { getLogs, createLog, updateLog, deleteLog, addComment }                        from "../controllers/workLogController.js";
import { getTickets, createTicket, updateTicketStatus, addReply, deleteTicket,
         assignTicket, getTicketTasks }                                                from "../controllers/ticketController.js";
import { getLeaves, createLeave, reviewLeave, deleteLeave }                            from "../controllers/leaveController.js";
import { getConversation, sendMessage, getInbox, getUnreadCount }                     from "../controllers/messageController.js";
import { getNotifications, getUnreadNotifCount, markRead, markAllRead }               from "../controllers/notificationController.js";
import { getTeams, createTeam, updateTeam, deleteTeam, addMember,
         removeMember, getTeamLeadDashboard }                                          from "../controllers/teamController.js";
import { getTodos, createTodo, updateTodo, deleteTodo }                               from "../controllers/todoController.js";

const router = express.Router();
router.use(protect);

router.get("/sprints",              getSprints);
router.post("/sprints",             adminOnly, createSprint);
router.put("/sprints/:id",          adminOnly, updateSprint);
router.delete("/sprints/:id",       adminOnly, deleteSprint);

router.get("/tasks",                getTasks);
router.post("/tasks",               adminOnly, createTask);
router.put("/tasks/:id",            updateTask);
router.delete("/tasks/:id",         adminOnly, deleteTask);
router.post("/tasks/:id/comment",   addTaskComment);

router.get("/work-logs",            getLogs);
router.post("/work-logs",           createLog);
router.put("/work-logs/:id",        updateLog);
router.delete("/work-logs/:id",     deleteLog);
router.post("/work-logs/:id/comment", addComment);

// ── Tickets 
router.get("/tickets",                getTickets);
router.post("/tickets",               createTicket);
router.put("/tickets/:id/status",     adminOnly, updateTicketStatus);
router.put("/tickets/:id/assign",     adminOnly, assignTicket);
router.get("/tickets/:id/tasks",      getTicketTasks);
router.post("/tickets/:id/reply",     addReply);
router.delete("/tickets/:id",         deleteTicket);

router.get("/leaves",               getLeaves);
router.post("/leaves",              createLeave);
router.put("/leaves/:id/review",    adminOnly, reviewLeave);
router.delete("/leaves/:id",        deleteLeave);

router.get("/messages/inbox",           getInbox);
router.get("/messages/unread-count",    getUnreadCount);
router.get("/messages/:userId",         getConversation);
router.post("/messages",                sendMessage);

router.get("/notifications",                getNotifications);
router.get("/notifications/unread-count",   getUnreadNotifCount);
router.put("/notifications/:id/read",       markRead);
router.put("/notifications/mark-all-read",  markAllRead);

router.get("/teams",                        getTeams);
router.post("/teams",                       adminOnly, createTeam);
router.put("/teams/:id",                    adminOnly, updateTeam);
router.delete("/teams/:id",                 adminOnly, deleteTeam);
router.post("/teams/:id/members",           adminOnly, addMember);
router.delete("/teams/:id/members/:userId", adminOnly, removeMember);

router.get("/todos",        getTodos);
router.post("/todos",       createTodo);
router.put("/todos/:id",    updateTodo);
router.delete("/todos/:id", deleteTodo);

router.get("/team-lead/dashboard", getTeamLeadDashboard);

export default router;