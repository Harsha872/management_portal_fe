import express from "express";
import { protect, adminOnly } from "../middleware/authMiddleware.js";
import {
  getDashboardStats,
  getEmployeeWorkStats,
  getAllEmployees,
  getAllUsers,
  addEmployee,
  updateEmployee,
  resetEmployeePassword,
  toggleEmployeeStatus,
  deleteEmployee,
} from "../controllers/adminController.js";

const router = express.Router();
router.use(protect, adminOnly);

router.get("/stats",                        getDashboardStats);
router.get("/employee-work-stats",          getEmployeeWorkStats);
router.get("/employees",                    getAllEmployees);
router.get("/users",                        getAllUsers);
router.post("/employees",                   addEmployee);
router.put("/employees/:id",                updateEmployee);
router.put("/employees/:id/reset-password", resetEmployeePassword);
router.put("/employees/:id/toggle-status",  toggleEmployeeStatus);
router.delete("/employees/:id",             deleteEmployee);

export default router;
