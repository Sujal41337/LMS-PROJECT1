const express = require('express');
const cors    = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path    = require('path');
const fs      = require('fs');
const multer  = require('multer');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Upload Directory ────────────────────────────────────────────────────────
const UPLOAD_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  console.log('Created uploads/ directory');
}

// ── Multer Configuration ────────────────────────────────────────────────────
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/msword',                                                         // .doc
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',    // .docx
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    // Sanitise original name then prepend timestamp to avoid collisions
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname),
      false
    );
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
});

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Serve uploaded files at /uploads/*
app.use('/uploads', express.static(UPLOAD_DIR));

// ── SQLite Database ─────────────────────────────────────────────────────────
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
    process.exit(1);
  }
  console.log('Database connected.');
  initDatabase();
});

// Enable WAL for better concurrency + foreign keys
db.run('PRAGMA journal_mode = WAL');
db.run('PRAGMA foreign_keys = ON');

function initDatabase() {
  db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      name    TEXT,
      role    TEXT,
      email   TEXT UNIQUE,
      avatar  TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS courses (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT,
      code       TEXT UNIQUE,
      instructor TEXT,
      progress   INTEGER DEFAULT 0,
      image      TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS assignments (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT,
      course_id  INTEGER,
      due_date   TEXT,
      status     TEXT DEFAULT 'pending',
      FOREIGN KEY (course_id) REFERENCES courses (id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS announcements (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      title   TEXT,
      content TEXT,
      date    TEXT,
      author  TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS grades (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id       INTEGER,
      assignment_name TEXT,
      score           INTEGER,
      max_score       INTEGER,
      grade           TEXT,
      date            TEXT,
      FOREIGN KEY (course_id) REFERENCES courses (id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS books (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT,
      author      TEXT,
      cover       TEXT,
      status      TEXT,
      return_date TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS activities (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      action  TEXT,
      details TEXT,
      time    TEXT,
      type    TEXT,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )`);

    // ── NEW: Submissions table ──────────────────────────────────────────────
    db.run(`CREATE TABLE IF NOT EXISTS submissions (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      assignment_id   INTEGER,
      user_id         INTEGER,
      file_name       TEXT,          -- original filename shown to user
      file_path       TEXT,          -- path on disk relative to uploads/
      file_size       INTEGER,       -- bytes
      mime_type       TEXT,
      comments        TEXT,
      submitted_at    TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (assignment_id) REFERENCES assignments (id),
      FOREIGN KEY (user_id)       REFERENCES users (id)
    )`, (err) => {
      if (err) console.error('Table creation error:', err.message);
    });

    // Seed data if courses table is empty
    db.get('SELECT COUNT(*) AS count FROM courses', (err, row) => {
      if (!err && row.count === 0) {
        console.log('Seeding initial data…');
        populateDummyData();
      }
    });
  });
}

function populateDummyData() {
  const u = db.prepare(`INSERT INTO users (name, role, email, avatar) VALUES (?, ?, ?, ?)`);
  u.run('Arjun Tendulkar', 'Student', 'arjun.kumar@edunexus.ac.in',
        'https://i.pravatar.cc/150?u=arjun');
  u.finalize();

  const c = db.prepare(`INSERT INTO courses (title, code, instructor, progress, image) VALUES (?, ?, ?, ?, ?)`);
  c.run('Data Structures & Algorithms', 'CS301', 'Prof. Ramesh Patel', 68, '');
  c.run('Computer Networks',            'CS305', 'Dr. Sunita Mehra',   55, '');
  c.run('Engineering Mathematics III',  'MA201', 'Prof. A. Sharma',    72, '');
  c.finalize();

  const a = db.prepare(`INSERT INTO assignments (title, course_id, due_date, status) VALUES (?, ?, ?, ?)`);
  a.run('Data Structures Lab Report — Linked Lists', 1, '2026-03-25', 'pending');
  a.run('Calculus Problem Set 4 — Integration',      3, '2026-03-22', 'pending');
  a.run('Essay: Networking Protocols — OSI Model',   2, '2026-03-25', 'pending');
  a.finalize();

  const an = db.prepare(`INSERT INTO announcements (title, content, date, author) VALUES (?, ?, ?, ?)`);
  an.run('Mid-Semester Exam Schedule', 'Exams begin April 5.', '2026-03-24', 'Prof. Ramesh Patel');
  an.run('TechCorp Campus Drive',     'Pre-register by March 26.', '2026-03-23', 'T&P Cell');
  an.finalize();

  const g = db.prepare(`INSERT INTO grades (course_id, assignment_name, score, max_score, grade, date) VALUES (?, ?, ?, ?, ?, ?)`);
  g.run(1, 'Quiz 1',   18, 20,  'A',  '2026-02-10');
  g.run(1, 'Midterm',  62, 80,  'A',  '2026-03-05');
  g.run(3, 'Problem Set 1', 100, 100, 'A', '2026-02-15');
  g.finalize();

  const b = db.prepare(`INSERT INTO books (title, author, cover, status, return_date) VALUES (?, ?, ?, ?, ?)`);
  b.run('Introduction to Algorithms (4th Ed.)', 'CLRS',          '📘', 'Issued',     '2026-03-26');
  b.run('Operating System Concepts (10th Ed.)', 'Silberschatz',  '📙', 'Issued',     '2026-03-31');
  b.run('Clean Code',                           'Robert Martin', '📗', 'Available',  '');
  b.finalize();

  const ac = db.prepare(`INSERT INTO activities (user_id, action, details, time, type) VALUES (?, ?, ?, ?, ?)`);
  ac.run(1, 'Assignment submitted', 'Algorithm Analysis Report', 'Today, 9:14 AM', 'emerald');
  ac.run(1, 'Grade posted',         'CS301 Quiz 3 — 92/100',    'Yesterday, 4:30 PM', 'blue');
  ac.run(1, 'Book issued',          'Introduction to Algorithms', '2 days ago',    'amber');
  ac.finalize();
}

// ╔══════════════════════════════════════════════════════════════════════════╗
// ║  REST API                                                               ║
// ╚══════════════════════════════════════════════════════════════════════════╝

// ── GET /api/user ───────────────────────────────────────────────────────────
app.get('/api/user', (req, res) => {
  db.get('SELECT * FROM users LIMIT 1', (err, row) => {
    if (err) return res.status(500).json({ error: 'Database error', detail: err.message });
    if (!row) return res.status(404).json({ error: 'No user found' });
    res.json(row);
  });
});

// ── GET /api/courses ────────────────────────────────────────────────────────
app.get('/api/courses', (req, res) => {
  db.all('SELECT * FROM courses', (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error', detail: err.message });
    res.json(rows);
  });
});

// ── GET /api/assignments ────────────────────────────────────────────────────
app.get('/api/assignments', (req, res) => {
  db.all(`
    SELECT a.*, c.title AS course_title, c.code AS course_code
    FROM assignments a
    JOIN courses c ON a.course_id = c.id
    ORDER BY a.due_date ASC
  `, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error', detail: err.message });
    res.json(rows);
  });
});

// ── GET /api/announcements ──────────────────────────────────────────────────
app.get('/api/announcements', (req, res) => {
  db.all('SELECT * FROM announcements ORDER BY date DESC', (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error', detail: err.message });
    res.json(rows);
  });
});

// ── GET /api/grades ─────────────────────────────────────────────────────────
app.get('/api/grades', (req, res) => {
  db.all(`
    SELECT g.*, c.title AS course_title, c.code AS course_code
    FROM grades g
    JOIN courses c ON g.course_id = c.id
  `, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error', detail: err.message });
    res.json(rows);
  });
});

// ── GET /api/books ──────────────────────────────────────────────────────────
app.get('/api/books', (req, res) => {
  db.all('SELECT * FROM books', (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error', detail: err.message });
    res.json(rows);
  });
});

// ── GET /api/activities ─────────────────────────────────────────────────────
app.get('/api/activities', (req, res) => {
  db.all('SELECT * FROM activities ORDER BY id DESC LIMIT 20', (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error', detail: err.message });
    res.json(rows);
  });
});

// ── GET /api/stats ──────────────────────────────────────────────────────────
app.get('/api/stats', (req, res) => {
  // Compute real stats from the DB
  db.get('SELECT COUNT(*) AS total FROM courses',               (e1, courses) => {
  db.get("SELECT COUNT(*) AS total FROM assignments WHERE status='pending'", (e2, pending) => {
  db.get("SELECT COUNT(*) AS total FROM books WHERE status='Issued'",        (e3, books) => {
  db.get("SELECT AVG(CAST(score AS REAL)/CAST(max_score AS REAL)*10) AS cgpa FROM grades", (e4, gpa) => {
    if (e1 || e2 || e3 || e4) return res.status(500).json({ error: 'Stats query failed' });
    res.json({
      enrolledCourses:    courses?.total ?? 0,
      pendingAssignments: pending?.total ?? 0,
      cgpa:               gpa?.cgpa ? parseFloat(gpa.cgpa.toFixed(1)) : 0,
      booksIssued:        books?.total ?? 0,
    });
  });});});});
});

// ── GET /api/submissions ────────────────────────────────────────────────────
app.get('/api/submissions', (req, res) => {
  db.all(`
    SELECT s.*, a.title AS assignment_title, c.code AS course_code
    FROM submissions s
    JOIN assignments a ON s.assignment_id = a.id
    JOIN courses     c ON a.course_id     = c.id
    ORDER BY s.submitted_at DESC
  `, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error', detail: err.message });
    res.json(rows);
  });
});

// ── POST /api/submissions ── THE MAIN UPLOAD ENDPOINT ──────────────────────
app.post('/api/submissions', (req, res) => {
  upload.single('file')(req, res, (multerErr) => {

    // ── Multer-level errors ──────────────────────────────────────────────
    if (multerErr) {
      if (multerErr.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          error: 'File too large',
          detail: 'Maximum allowed size is 10 MB.',
        });
      }
      if (multerErr.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(415).json({
          error: 'Unsupported file type',
          detail: 'Please upload a PDF, DOC, DOCX, or image file (JPEG/PNG/GIF/WEBP).',
        });
      }
      return res.status(400).json({ error: 'Upload error', detail: multerErr.message });
    }

    // ── Validate: file must be present ───────────────────────────────────
    if (!req.file) {
      return res.status(400).json({
        error: 'No file uploaded',
        detail: 'Please attach a file before submitting.',
      });
    }

    const { assignment_id, user_id = 1, comments = '' } = req.body;

    // ── Validate: assignment_id required ─────────────────────────────────
    if (!assignment_id) {
      // Remove orphaned file
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({
        error: 'Missing assignment',
        detail: 'assignment_id is required.',
      });
    }

    const asnId  = parseInt(assignment_id, 10);
    const userId = parseInt(user_id, 10);

    if (isNaN(asnId) || asnId <= 0) {
      fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: 'Invalid assignment_id' });
    }

    // ── Check assignment exists ──────────────────────────────────────────
    db.get('SELECT id, due_date, status FROM assignments WHERE id = ?', [asnId], (err, asn) => {
      if (err) {
        fs.unlink(req.file.path, () => {});
        return res.status(500).json({ error: 'Database error', detail: err.message });
      }
      if (!asn) {
        fs.unlink(req.file.path, () => {});
        return res.status(404).json({ error: 'Assignment not found' });
      }

      // ── Edge case: already submitted ────────────────────────────────────
      db.get(
        'SELECT id FROM submissions WHERE assignment_id = ? AND user_id = ?',
        [asnId, userId],
        (e2, existing) => {
          if (e2) {
            fs.unlink(req.file.path, () => {});
            return res.status(500).json({ error: 'Database error', detail: e2.message });
          }
          if (existing) {
            fs.unlink(req.file.path, () => {});
            return res.status(409).json({
              error: 'Already submitted',
              detail: 'You have already submitted this assignment. Contact your professor to resubmit.',
            });
          }

          // ── Edge case: past due date ─────────────────────────────────────
          const now     = new Date();
          const dueDate = new Date(asn.due_date);
          const isLate  = now > dueDate;

          // ── Insert submission record ─────────────────────────────────────
          const relPath = path.relative(UPLOAD_DIR, req.file.path).replace(/\\/g, '/');

          db.run(
            `INSERT INTO submissions
               (assignment_id, user_id, file_name, file_path, file_size, mime_type, comments)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              asnId,
              userId,
              req.file.originalname,
              relPath,
              req.file.size,
              req.file.mimetype,
              comments.trim(),
            ],
            function (e3) {
              if (e3) {
                fs.unlink(req.file.path, () => {});
                return res.status(500).json({ error: 'Could not save submission', detail: e3.message });
              }

              const submissionId = this.lastID;

              // Mark assignment as submitted
              db.run(
                "UPDATE assignments SET status = 'submitted' WHERE id = ?",
                [asnId]
              );

              // Log activity
              db.run(
                `INSERT INTO activities (user_id, action, details, time, type)
                 VALUES (?, ?, ?, datetime('now','localtime'), ?)`,
                [userId, 'Assignment submitted', req.file.originalname, 'emerald']
              );

              return res.status(201).json({
                success: true,
                submissionId,
                fileName:  req.file.originalname,
                fileSize:  req.file.size,
                mimeType:  req.file.mimetype,
                isLate,
                message: isLate
                  ? 'Submitted successfully, but after the due date.'
                  : 'Assignment submitted successfully!',
              });
            }
          );
        }
      );
    });
  });
});

// ── DELETE /api/submissions/:id (admin / retract before grading) ────────────
app.delete('/api/submissions/:id', (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid submission id' });

  db.get('SELECT * FROM submissions WHERE id = ?', [id], (err, sub) => {
    if (err)  return res.status(500).json({ error: err.message });
    if (!sub) return res.status(404).json({ error: 'Submission not found' });

    const fileFull = path.join(UPLOAD_DIR, sub.file_path);
    db.run('DELETE FROM submissions WHERE id = ?', [id], (e2) => {
      if (e2) return res.status(500).json({ error: e2.message });
      // Attempt to remove the file (best effort)
      fs.unlink(fileFull, () => {});
      // Revert assignment status
      db.run("UPDATE assignments SET status = 'pending' WHERE id = ?", [sub.assignment_id]);
      res.json({ success: true, message: 'Submission retracted.' });
    });
  });
});

// ── Global error handler ────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error', detail: err.message });
});

// ── Catch-all (SPA) ─────────────────────────────────────────────────────────
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ── Start server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`EduNexus LMS running → http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close(() => {
    console.log('Database closed. Goodbye.');
    process.exit(0);
  });
});
