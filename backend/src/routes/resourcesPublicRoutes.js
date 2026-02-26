import { Router } from 'express';
import { listPublicResources } from '../controllers/resourcesPublicController.js';

const router = Router();
router.get('/', listPublicResources);

export default router;
