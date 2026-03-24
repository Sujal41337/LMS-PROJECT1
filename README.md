# 🎓 EduNexus — College Learning Management System

A professional, fully responsive LMS web application designed for college management — built for both **students** and **teachers**.

![EduNexus LMS](https://img.shields.io/badge/EduNexus-LMS-blue?style=for-the-badge)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

---

## ✨ Features

### 👨‍🎓 Student Features
- **Dashboard** — Personalized welcome, stats overview, upcoming deadlines, mini calendar, activity feed
- **My Courses** — Enrolled courses with progress tracking, chip filters (Core / Elective / Lab)
- **Assignments** — Pending/Submitted/Graded tabs, file upload submission modal, due-date urgency indicators
- **Gradebook** — SGPA/CGPA stats, full course-wise grade table (Quiz, Mid-sem, Assignments)
- **Profile** — Student info, academic summary (CGPA, attendance, credits earned)

### 👩‍🏫 Teacher Features
- **Course Management** — Create and manage courses, upload content
- **Announcements Board** — Post college-wide or course-specific announcements with categories
- **Gradebook** — View and update student grades per assignment/quiz

### 🏛️ Library Management
- Book catalog with availability status (Available / Issued / Low Stock / E-Book)
- Search by title, author, ISBN, or subject
- Filter by department and book type
- Issue, Reserve, Renew, and Return books
- My Issued Books table with due dates

### 📢 Announcements
- College-wide notice board
- Category tags: Academic, Exam, Event, Placement, Library
- Author avatars and timestamps

---

## 🗂️ Project Structure

```
edunexus-lms/
├── index.html          # Main SPA entry point (all views)
├── README.md           # Project documentation
├── css/
│   └── styles.css      # Extracted global styles (CSS variables, components)
├── js/
│   └── app.js          # Navigation, modal, and interaction logic
├── pages/
│   ├── dashboard.html  # Dashboard view snippet
│   ├── courses.html    # Courses view snippet
│   ├── assignments.html
│   ├── gradebook.html
│   ├── announcements.html
│   ├── library.html
│   └── profile.html
└── assets/
    └── fonts/          # Font references (Google Fonts: DM Sans, Playfair Display)
```

---

## 🚀 Getting Started

### Option 1 — Open directly in browser
```bash
# Just open the file
open index.html
# or double-click index.html in your file explorer
```

### Option 2 — Serve locally
```bash
# Python
python -m http.server 3000

# Node.js (npx)
npx serve .

# Then open http://localhost:3000
```

### Option 3 — Deploy
Upload to any static hosting:
- **Netlify** — drag & drop the folder at netlify.com/drop
- **Vercel** — `npx vercel`
- **GitHub Pages** — push to a repo and enable Pages in Settings

---

## 🎨 Design System

| Token | Value |
|-------|-------|
| Primary Blue | `#1d5bac` / `#2070d8` |
| Blue Dark | `#0d1f3c` |
| Accent Teal | `#06b6d4` |
| Accent Emerald | `#10b981` |
| Accent Amber | `#f59e0b` |
| Font Heading | Playfair Display |
| Font Body | DM Sans |
| Border Radius | 8px / 12px / 18px / 24px |

---

## 🛠️ Tech Stack

- **HTML5** — Semantic single-page app structure
- **CSS3** — Custom properties, Grid, Flexbox, animations
- **Vanilla JavaScript** — Navigation, modals, tab switching
- **Google Fonts** — DM Sans + Playfair Display

No frameworks. No build tools. No dependencies. Just open and run.

---

## 📋 Upcoming / TODO

- [ ] Backend integration (Node.js / Django / Laravel)
- [ ] Teacher dashboard view toggle
- [ ] Real file upload with progress bar
- [ ] Dark mode toggle
- [ ] Mobile responsive sidebar (hamburger menu)
- [ ] Authentication pages (Login / Register)
- [ ] Database integration (students, courses, grades)
- [ ] REST API for all LMS operations
- [ ] Email notification system

---

## 📄 License

MIT License — free to use, modify, and distribute.

---

> Built with ❤️ for modern college management · EduNexus v3.2
