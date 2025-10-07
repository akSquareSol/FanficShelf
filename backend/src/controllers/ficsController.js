import { pool } from '../db/pool.js';

export async function listFics(req, res) {
  const { ratingMin, ratingMax, genre, tag, status, source, hasUrl, q, sort, page = 1, pageSize = 20 } = req.query;
  const limit = Math.min(parseInt(pageSize, 10) || 20, 100);
  const offset = (Math.max(parseInt(page, 10) || 1, 1) - 1) * limit;

  const where = [];
  const params = [];
  if (ratingMin) { params.push(Number(ratingMin)); where.push(`rating >= $${params.length}`); }
  if (ratingMax) { params.push(Number(ratingMax)); where.push(`rating <= $${params.length}`); }
  if (genre) { params.push(genre); where.push(`$${params.length} = ANY(genres)`); }
  if (tag) { params.push(tag); where.push(`$${params.length} = ANY(tags)`); }
  if (status) { params.push(status); where.push(`status = $${params.length}`); }
  if (source) { params.push(source); where.push(`source_site = $${params.length}`); }
  if (hasUrl === 'true') { where.push(`source_url IS NOT NULL AND source_url <> ''`); }
  if (hasUrl === 'false') { where.push(`(source_url IS NULL OR source_url = '')`); }
  if (q) { params.push(`%${q}%`); where.push(`(LOWER(title) LIKE LOWER($${params.length}) OR LOWER(summary) LIKE LOWER($${params.length}))`); }

  const orderBy = (() => {
    switch (sort) {
      case 'rating_desc': return 'rating DESC NULLS LAST';
      case 'rating_asc': return 'rating ASC NULLS LAST';
      case 'word_desc': return 'word_count DESC NULLS LAST';
      case 'word_asc': return 'word_count ASC NULLS LAST';
      case 'recent': return 'date_added DESC NULLS LAST';
      default: return 'date_added DESC NULLS LAST';
    }
  })();

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sql = `SELECT * FROM fics ${whereSql} ORDER BY ${orderBy} LIMIT ${limit} OFFSET ${offset}`;
  const countSql = `SELECT COUNT(*) FROM fics ${whereSql}`;

  const [listResult, countResult] = await Promise.all([
    pool.query(sql, params),
    pool.query(countSql, params)
  ]);

  const total = Number(countResult.rows[0].count || 0);
  res.json({ items: listResult.rows, total, page: Number(page || 1), pageSize: limit });
}

export async function getFicById(req, res) {
  const id = req.params.id;
  const result = await pool.query('SELECT * FROM fics WHERE id = $1', [id]);
  if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
  res.json(result.rows[0]);
}

export async function createFic(req, res) {
  const {
    title, authors = [], rating, word_count, genres = [], tags = [], source_url, source_site, status, chapters, language, summary, notes, date_published
  } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });
  const result = await pool.query(
    `INSERT INTO fics (title, authors, rating, word_count, genres, tags, source_url, source_site, status, chapters, language, summary, notes, date_published)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     RETURNING *`,
    [title, authors, rating ?? null, word_count ?? null, genres, tags, source_url ?? null, source_site ?? null, status ?? null, chapters ?? null, language ?? null, summary ?? null, notes ?? null, date_published ?? null]
  );
  res.status(201).json(result.rows[0]);
}

export async function updateFic(req, res) {
  const id = req.params.id;
  const fields = ['title','authors','rating','word_count','genres','tags','source_url','source_site','status','chapters','language','summary','notes','date_published'];
  const set = [];
  const params = [];
  fields.forEach((f) => {
    if (req.body[f] !== undefined) {
      params.push(req.body[f]);
      set.push(`${f} = $${params.length}`);
    }
  });
  if (!set.length) return res.status(400).json({ error: 'No fields' });
  params.push(id);
  const result = await pool.query(`UPDATE fics SET ${set.join(', ')}, date_modified = NOW() WHERE id = $${params.length} RETURNING *`, params);
  res.json(result.rows[0]);
}

export async function deleteFic(req, res) {
  const id = req.params.id;
  await pool.query('UPDATE fics SET deleted_at = NOW() WHERE id = $1', [id]);
  res.status(204).end();
}


