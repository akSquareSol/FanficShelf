import { parse as parseCsv } from "csv-parse/sync";
import XLSX from "xlsx";
import { pool, runTx } from "../db/pool.js";

const HEADER_TOKENS = [
  "title",
  "author",
  "score",
  "rating",
  "word",
  "url",
  "genre",
  "tag",
  "status",
  "chapter",
  "notes",
  "language",
  "published",
];

export function detectHeaderRow(rows) {
  const maxScan = Math.min(rows.length, 10);
  let bestRowIdx = -1;
  let bestScore = -1;
  for (let i = 0; i < maxScan; i++) {
    const row = rows[i] || [];
    const score = row.reduce((acc, cell) => {
      const v = String(cell || "").toLowerCase();
      return acc + (HEADER_TOKENS.some((t) => v.includes(t)) ? 1 : 0);
    }, 0);
    if (score > bestScore) {
      bestScore = score;
      bestRowIdx = i;
    }
  }
  return { headerIndex: bestRowIdx, confidence: bestScore };
}

export function normalizeHeader(name) {
  const raw = String(name || "").trim();
  const lower = raw.toLowerCase();
  const mappings = [
    { keys: ["title", "fic title"], to: "Title" },
    { keys: ["author", "authors"], to: "Author" },
    { keys: ["score", "rating"], to: "Rating" },
    { keys: ["word", "wordcount", "word count"], to: "WordCount" },
    { keys: ["url", "link"], to: "SourceURL" },
    { keys: ["genre", "genres"], to: "Genre" },
    { keys: ["tag", "tags"], to: "Tags" },
    { keys: ["status", "completed"], to: "Status" },
    { keys: ["chapter", "chapters"], to: "Chapters" },
    { keys: ["note", "notes"], to: "Notes" },
    { keys: ["language", "lang"], to: "Language" },
    { keys: ["date", "published", "date published"], to: "DatePublished" },
  ];
  for (const m of mappings) {
    if (m.keys.some((k) => lower.includes(k))) return m.to;
  }
  return raw || "Unnamed";
}

export function parseUploadToRows(buffer, originalname, { headerHints } = {}) {
  const name = originalname.toLowerCase();
  if (name.endsWith(".csv")) {
    const text = buffer.toString();
    const rows = parseCsv(text, { relax_column_count: true });
    return { kind: "csv", rows };
  }
  const wb = XLSX.read(buffer, { type: "buffer" });
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(ws, {
    header: 1,
    blankrows: false,
    defval: "",
  });
  return { kind: "excel", sheetName, rows };
}

export function toRecords(parsed, { mapping } = {}) {
  const rows = parsed.rows || [];
  const { headerIndex } = detectHeaderRow(rows);
  const headerRow = rows[headerIndex] || [];
  const headers = headerRow.map(normalizeHeader);
  const map = mapping || Object.fromEntries(headers.map((h, i) => [h, i]));
  const dataRows = rows.slice(headerIndex + 1);
  const records = dataRows.map((r, idx) => {
    const get = (key) => {
      const col = map[key];
      if (col === undefined) return "";
      return r[col] ?? "";
    };
    return {
      Title: String(get("Title")).trim(),
      Author: String(get("Author")).trim(),
      Rating: normalizeRating(get("Rating")),
      WordCount: normalizeWordCount(get("WordCount")),
      Genre: splitList(get("Genre")),
      Tags: splitList(get("Tags")),
      SourceURL: String(get("SourceURL")).trim(),
      Status: normalizeStatus(get("Status")),
      Chapters:
        parseInt(String(get("Chapters")).replace(/\D+/g, "") || "0", 10) ||
        null,
      Notes: String(get("Notes")).trim() || null,
      Language: String(get("Language")).trim() || null,
      DatePublished: normalizeDate(get("DatePublished")),
    };
  });
  return { headers, headerIndex, records };
}

export function splitList(v) {
  const s = String(v || "").trim();
  if (!s) return [];
  return s
    .split(/[,;|]/)
    .map((x) => x.trim())
    .filter(Boolean);
}

export function normalizeWordCount(v) {
  const s = String(v || "")
    .trim()
    .toLowerCase();
  if (!s) return null;
  const match = s.match(/([0-9,.]+)\s*(k|m)?/);
  if (!match) return Number.parseInt(s.replace(/\D+/g, ""), 10) || null;
  let num = Number(match[1].replace(/[,]/g, ""));
  const unit = match[2];
  if (unit === "k") num = Math.round(num * 1000);
  if (unit === "m") num = Math.round(num * 1000000);
  return Number.isFinite(num) ? num : null;
}

export function normalizeRating(v) {
  const s = String(v ?? "").trim();
  if (!s) return null;
  const num = Number(String(s).replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(10, num));
}

export function normalizeStatus(v) {
  const s = String(v || "")
    .toLowerCase()
    .trim();
  if (!s) return null;
  if (/one.?shot/.test(s)) return "One-shot";
  if (/complete/.test(s)) return "Completed";
  if (/ongoing|wip|in progress/.test(s)) return "Ongoing";
  return s;
}

export function normalizeDate(v) {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

export function computeDuplicateKey(r) {
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const titleAuthor = `${norm(r.Title)}|${norm(r.Author)}`;
  return { titleAuthor, source: (r.SourceURL || "").trim().toLowerCase() };
}

export async function buildDryRunReport(parsed, { mapping } = {}) {
  const { records, headerIndex, headers } = toRecords(parsed, { mapping });
  const preview = records.slice(0, 20);
  const errors = [];
  const valid = [];
  const duplicates = [];

  // Load existing keys
  const existing = new Map();
  const existingByUrl = new Map();
  const q = await pool.query(
    `SELECT id, LOWER(COALESCE(source_url, '')) AS url, LOWER(title) AS title, authors FROM fics`
  );
  for (const row of q.rows) {
    const authors = Array.isArray(row.authors)
      ? row.authors.join(", ")
      : String(row.authors || "");
    const key = `${String(row.title || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()}|${authors
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()}`;
    existing.set(key, row.id);
    if (row.url) existingByUrl.set(row.url, row.id);
  }

  const seenFileKeys = new Set();

  records.forEach((r, idx) => {
    const rowNum = headerIndex + 1 + idx + 1;
    if (!r.Title) {
      errors.push({ row: rowNum, reason: "Missing Title" });
      return;
    }
    const key = computeDuplicateKey(r);
    const fileDup =
      seenFileKeys.has(key.titleAuthor) ||
      (key.source && seenFileKeys.has(key.source));
    const existingDup =
      existing.has(key.titleAuthor) ||
      (key.source && existingByUrl.has(key.source));
    if (fileDup || existingDup) {
      duplicates.push({
        row: rowNum,
        record: r,
        duplicateOf:
          existing.get(key.titleAuthor) ||
          existingByUrl.get(key.source) ||
          "file",
      });
      seenFileKeys.add(key.titleAuthor);
      if (key.source) seenFileKeys.add(key.source);
      return;
    }
    // Validate fields
    if (r.WordCount !== null && !Number.isFinite(r.WordCount)) {
      errors.push({ row: rowNum, reason: "Invalid WordCount" });
      return;
    }
    valid.push({ row: rowNum, record: r });
    seenFileKeys.add(key.titleAuthor);
    if (key.source) seenFileKeys.add(key.source);
  });

  return {
    meta: { headers, headerIndex },
    preview,
    counts: {
      total: records.length,
      valid: valid.length,
      duplicates: duplicates.length,
      errors: errors.length,
    },
    valid,
    duplicates,
    errors,
  };
}

export async function applyImportRows(
  parsed,
  { mapping, dedupeStrategy = "merge" } = {}
) {
  const report = await buildDryRunReport(parsed, { mapping });
  const { valid } = report;
  const fileName = "upload";
  let inserted = 0;
  let merged = 0;
  let skipped = 0;
  let errored = 0;
  const rowErrors = [];

  const result = await runTx(async (client) => {
    const insImport = await client.query(
      `INSERT INTO imports (user_id, file_name, rows_received, rows_imported, rows_skipped, rows_errored)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [null, fileName, report.counts.total, 0, 0, 0]
    );
    const importId = insImport.rows[0].id;

    const toNull = (v) => {
      const s = v === undefined || v === null ? null : String(v).trim();
      return s === null || s === "" ? null : s;
    };
    const toIntOrNull = (v) => {
      const n = Number.parseInt(String(v ?? "").replace(/\D+/g, ""), 10);
      return Number.isFinite(n) ? n : null;
    };
    const toFloatOrNull = (v) => {
      const n = Number.parseFloat(String(v ?? "").replace(/[^0-9.]/g, ""));
      return Number.isFinite(n) ? n : null;
    };

    for (const v of valid) {
      const r = v.record;
      const authors = splitList(r.Author)
        .map((a) => a.trim())
        .filter(Boolean);

      // Use a savepoint so row-level failures don't abort the whole import
      await client.query("SAVEPOINT sp_row");
      try {
        // Try find duplicate
        let existing = null;
        if (r.SourceURL) {
          const ex1 = await client.query(
            "SELECT * FROM fics WHERE LOWER(source_url) = LOWER($1) LIMIT 1",
            [r.SourceURL]
          );
          existing = ex1.rows[0] || null;
        }
        if (!existing) {
          const ex2 = await client.query(
            'SELECT * FROM fics WHERE LOWER(title) = LOWER($1) AND LOWER(array_to_string(authors, ", ")) = LOWER($2) LIMIT 1',
            [r.Title, authors.join(", ")]
          );
          existing = ex2.rows[0] || null;
        }

        if (existing) {
          if (dedupeStrategy === "skip") {
            skipped++;
            await client.query("RELEASE SAVEPOINT sp_row");
            continue;
          }
          if (dedupeStrategy === "keep-both") {
            await client.query(
              `INSERT INTO fics (title, authors, rating, word_count, genres, tags, source_url, status, chapters, language, summary, notes, date_published, raw_import_row_id)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
              [
                toNull(r.Title),
                authors,
                toFloatOrNull(r.Rating),
                toIntOrNull(r.WordCount),
                r.Genre,
                r.Tags,
                toNull(r.SourceURL),
                toNull(r.Status),
                toIntOrNull(r.Chapters),
                toNull(r.Language),
                null,
                toNull(r.Notes),
                toNull(r.DatePublished),
                importId,
              ]
            );
            inserted++;
            await client.query("RELEASE SAVEPOINT sp_row");
            continue;
          }
          // merge
          const mergedGenres = Array.from(
            new Set([...(existing.genres || []), ...r.Genre])
          );
          const mergedTags = Array.from(
            new Set([...(existing.tags || []), ...r.Tags])
          );
          await client.query(
            `UPDATE fics SET 
              authors = CASE WHEN array_length(authors,1) IS NULL OR array_length(authors,1)=0 THEN $1 ELSE authors END,
              rating = COALESCE($2, rating),
              word_count = COALESCE($3, word_count),
              genres = $4,
              tags = $5,
              source_url = COALESCE(NULLIF($6,''), source_url),
              status = COALESCE($7, status),
              chapters = COALESCE($8, chapters),
              language = COALESCE($9, language),
              notes = COALESCE($10, notes),
              date_published = COALESCE($11, date_published),
              date_modified = NOW()
            WHERE id = $12`,
            [
              authors,
              toFloatOrNull(r.Rating),
              toIntOrNull(r.WordCount),
              mergedGenres,
              mergedTags,
              toNull(r.SourceURL),
              toNull(r.Status),
              toIntOrNull(r.Chapters),
              toNull(r.Language),
              toNull(r.Notes),
              toNull(r.DatePublished),
              existing.id,
            ]
          );
          merged++;
          await client.query("RELEASE SAVEPOINT sp_row");
          continue;
        }

        await client.query(
          `INSERT INTO fics (title, authors, rating, word_count, genres, tags, source_url, status, chapters, language, summary, notes, date_published, raw_import_row_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
          [
            toNull(r.Title),
            authors,
            toFloatOrNull(r.Rating),
            toIntOrNull(r.WordCount),
            r.Genre,
            r.Tags,
            toNull(r.SourceURL),
            toNull(r.Status),
            toIntOrNull(r.Chapters),
            toNull(r.Language),
            null,
            toNull(r.Notes),
            toNull(r.DatePublished),
            importId,
          ]
        );
        inserted++;
        await client.query("RELEASE SAVEPOINT sp_row");
      } catch (e) {
        errored++;
        // Roll back to the savepoint for this row and continue
        await client.query("ROLLBACK TO SAVEPOINT sp_row");
        // Collect row-level error details for debugging/UX
        rowErrors.push({
          row: r,
          message: e?.message || String(e),
        });
      }
    }

    await client.query(
      "UPDATE imports SET rows_imported=$1, rows_skipped=$2, rows_errored=$3 WHERE id=$4",
      [inserted, skipped, errored, importId]
    );
    return { importId };
  });

  return {
    ...result,
    summary: {
      imported: inserted,
      merged,
      skipped,
      errors: errored,
      received: report.counts.total,
    },
    rowErrors,
  };
}
