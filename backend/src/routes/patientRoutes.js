import { Router } from 'express';
import { getHistoryByEmail, getMe, updateMe, changePassword, bookSlot, cancelSlot, cancelAppointment } from '../controllers/patientController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/history', getHistoryByEmail);
router.get('/me', requireAuth, requireRole(['patient']), getMe);
router.put('/me', requireAuth, requireRole(['patient']), updateMe);
router.put('/password', requireAuth, requireRole(['patient']), changePassword);
router.post('/slots/book', requireAuth, requireRole(['patient']), bookSlot);
router.post('/slots/cancel', requireAuth, requireRole(['patient']), cancelSlot);
router.post('/appointments/:appointmentId/cancel', requireAuth, requireRole(['patient']), cancelAppointment);

export default router;
