import { Router } from 'express';
import ficsRouter from './fics.js';
import importsRouter from './imports.js';
import reportsRouter from './reports.js';
import suggestionsRouter from './suggestions.js';

const router = Router();

router.use('/fics', ficsRouter);
router.use('/import', importsRouter);
router.use('/reports', reportsRouter);
router.use('/suggestions', suggestionsRouter);

export default router;


