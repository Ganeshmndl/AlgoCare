import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { listResources, createResource, updateResource, deleteResource, listAppointments, updateAppointmentStatus, deleteAppointment, listOpdCapacity, setDefaultOpdCapacityBulk, setOpdCapacityPlanBulk } from '../controllers/adminController.js';
import { createDoctorUser, resetPassword, listUsers, deleteUser, updateUserProfile, getUserProfile, updateDoctorByUser, updatePatientByUser } from '../controllers/adminUserController.js';
import { listPatients, createPatient, updatePatient, deletePatient } from '../controllers/adminPatientController.js';

const router = Router();

router.get('/resources', requireAuth, requireRole(['admin']), listResources);
router.post('/resources', requireAuth, requireRole(['admin']), createResource);
router.put('/resources/:id', requireAuth, requireRole(['admin']), updateResource);
router.delete('/resources/:id', requireAuth, requireRole(['admin']), deleteResource);
router.get('/appointments', requireAuth, requireRole(['admin']), listAppointments);
router.put('/appointments/:id/status', requireAuth, requireRole(['admin']), updateAppointmentStatus);
router.delete('/appointments/:id', requireAuth, requireRole(['admin']), deleteAppointment);
router.get('/users', requireAuth, requireRole(['admin']), listUsers);
router.post('/users/doctor', requireAuth, requireRole(['admin']), createDoctorUser);
router.put('/users/:userId/password', requireAuth, requireRole(['admin']), resetPassword);
router.put('/users/:userId/profile', requireAuth, requireRole(['admin']), updateUserProfile);
router.get('/users/:userId/full-profile', requireAuth, requireRole(['admin']), getUserProfile);
router.put('/doctors/by-user/:userId', requireAuth, requireRole(['admin']), updateDoctorByUser);
router.put('/patients/by-user/:userId', requireAuth, requireRole(['admin']), updatePatientByUser);
router.delete('/users/:userId', requireAuth, requireRole(['admin']), deleteUser);
router.get('/patients', requireAuth, requireRole(['admin']), listPatients);
router.post('/patients', requireAuth, requireRole(['admin']), createPatient);
router.put('/patients/:patientId', requireAuth, requireRole(['admin']), updatePatient);
router.delete('/patients/:patientId', requireAuth, requireRole(['admin']), deletePatient);
// OPD capacity bulk management
router.get('/opd/capacity', requireAuth, requireRole(['admin']), listOpdCapacity);
router.put('/opd/capacity/default', requireAuth, requireRole(['admin']), setDefaultOpdCapacityBulk);
router.put('/opd/capacity/plan', requireAuth, requireRole(['admin']), setOpdCapacityPlanBulk);

export default router;
