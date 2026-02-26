import { Router } from 'express';
import { getDoctorQueue, postCallNext, postComplete, postTicket, getPulse, postPause, postResume } from '../controllers/queueController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/doctor/:doctorId', getDoctorQueue);
router.get('/pulse', getPulse);
router.post('/doctor/:doctorId/call-next', requireAuth, requireRole(['doctor', 'admin']), postCallNext);
router.post('/doctor/:doctorId/complete', requireAuth, requireRole(['doctor', 'admin']), postComplete);
router.post('/doctor/:doctorId/pause', requireAuth, requireRole(['doctor', 'admin']), postPause);
router.post('/doctor/:doctorId/resume', requireAuth, requireRole(['doctor', 'admin']), postResume);
router.post('/ticket', postTicket);

export default router;
