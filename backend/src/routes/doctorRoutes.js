import { Router } from "express";
import {
  getProfile,
  updateProfile,
  getSlots,
  createSlot,
  deleteSlot,
  getMyAppointments,
  cancelMyAppointment,
  getOpdCapacity,
  setOpdCapacity,
} from "../controllers/doctorController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.get("/me", requireAuth, requireRole(["doctor"]), getProfile);
router.put("/me", requireAuth, requireRole(["doctor"]), updateProfile);
router.get("/slots", requireAuth, requireRole(["doctor"]), getSlots);
router.post("/slots", requireAuth, requireRole(["doctor"]), createSlot);
router.delete(
  "/slots/:slotId",
  requireAuth,
  requireRole(["doctor"]),
  deleteSlot,
);
router.get(
  "/appointments",
  requireAuth,
  requireRole(["doctor"]),
  getMyAppointments,
);
router.put(
  "/appointments/:appointmentId/cancel",
  requireAuth,
  requireRole(["doctor"]),
  cancelMyAppointment,
);
router.get(
  "/opd/capacity",
  requireAuth,
  requireRole(["doctor"]),
  getOpdCapacity,
);
router.put(
  "/opd/capacity",
  requireAuth,
  requireRole(["doctor"]),
  setOpdCapacity,
);

export default router;
