import { parseUploadToRows, buildDryRunReport, applyImportRows } from '../services/importService.js';
import { pool } from '../db/pool.js';

export async function dryRunImport(req, res) {
  if (!req.file) return res.status(400).json({ error: 'File is required' });
  const { buffer, originalname } = req.file;
  const { headerHints, mapping } = req.body?.options ? JSON.parse(req.body.options) : {};
  const parsed = await parseUploadToRows(buffer, originalname, { headerHints });
  const report = await buildDryRunReport(parsed, { mapping });
  res.json(report);
}

export async function applyImport(req, res) {
  if (!req.file) return res.status(400).json({ error: 'File is required' });
  const { buffer, originalname } = req.file;
  const { headerHints, mapping, dedupeStrategy = 'merge' } = req.body?.options ? JSON.parse(req.body.options) : {};
  const parsed = await parseUploadToRows(buffer, originalname, { headerHints });
  const result = await applyImportRows(parsed, { mapping, dedupeStrategy });
  res.json(result);
}

export async function getImportLogs(req, res) {
  const result = await pool.query('SELECT * FROM imports ORDER BY created_at DESC LIMIT 200');
  res.json({ items: result.rows });
}


