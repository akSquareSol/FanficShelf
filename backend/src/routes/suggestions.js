import { Router } from 'express';
import { pool } from '../db/pool.js';

const router = Router();

router.post('/', async (req, res) => {
  const { email, message } = req.body;
  if (!message) return res.status(400).json({ error: 'message required' });
  const result = await pool.query(
    `INSERT INTO suggestions (email, message)
     VALUES ($1,$2) RETURNING *`,
    [email ?? null, message]
  );
  res.status(201).json(result.rows[0]);
});

export default router;


