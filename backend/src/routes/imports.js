import { Router } from 'express';
import multer from 'multer';
import * as ImportsController from '../controllers/importsController.js';

const router = Router();
const upload = multer({ limits: { fileSize: 20 * 1024 * 1024 } });

router.post('/dry-run', upload.single('file'), ImportsController.dryRunImport);
router.post('/apply', upload.single('file'), ImportsController.applyImport);
router.get('/logs', ImportsController.getImportLogs);

export default router;


