import { Router } from 'express';
import { listDoctors, getDoctorDetails, listPublicSlots } from '../controllers/doctorPublicController.js';

const router = Router();

router.get('/', listDoctors);
router.get('/:doctorId', getDoctorDetails);
router.get('/:doctorId/slots', listPublicSlots);

export default router;
