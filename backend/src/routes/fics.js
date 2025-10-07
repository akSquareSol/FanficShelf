import { Router } from 'express';
import * as FicsController from '../controllers/ficsController.js';

const router = Router();

router.get('/', FicsController.listFics);
router.get('/:id', FicsController.getFicById);
router.post('/', FicsController.createFic);
router.put('/:id', FicsController.updateFic);
router.delete('/:id', FicsController.deleteFic);

export default router;


