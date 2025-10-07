import { Router } from 'express';
import { pool } from '../db/pool.js';

const router = Router();

router.post('/', async (req, res) => {
  const { fic_id, type, message, url } = req.body;
  if (!message) return res.status(400).json({ error: 'message required' });
  const result = await pool.query(
    `INSERT INTO reports (fic_id, type, message, url)
     VALUES ($1,$2,$3,$4) RETURNING *`,
    [fic_id ?? null, type ?? null, message, url ?? null]
  );
  res.status(201).json(result.rows[0]);
});

export default router;


