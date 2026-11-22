# 🎓 SmartAttendance - Student Attendance Portal

A modern, responsive, and dynamic **Student Attendance Management System** built with HTML5, CSS3, and JavaScript, featuring complete **Role-Based Access Control (RBAC)**, cumulative attendance percentage calculations, shortage alerts (<75%), subject-wise breakdowns, interactive monthly calendars, and detailed student admissions.

---

## 🚀 Key Features

### 1. 🔐 Role-Based Access Control (RBAC)
- **Faculty / Teacher Portal**:
  - Daily Attendance Register (Present ✓, Absent ✕, Late ⏱).
  - Bulk actions: "Mark All Present", "Mark All Absent", and "Reset Date".
  - Cumulative attendance percentage tracking for every student.
  - New Student Admission modal capturing **all details** (Academic, Personal, Parent Contact, Address, Identifiers).
  - Edit & update any student profile anytime.
  - Student Dossier view with chronological attendance history.
  - Student Leave Application review (Approve / Reject).
  - Export comprehensive reports to CSV (Full roster and Attendance Defaulters list).
- **Student Portal**:
  - Personal Attendance Dashboard with interactive SVG circular gauge.
  - Real-time **Attendance Percentage** tracking with status pill (`Good Standing ≥75%` vs `Shortage Alert <75%`).
  - **Smart Attendance Calculator Advice**:
    - Calculates exactly how many classes you can safely miss.
    - Calculates how many consecutive classes you must attend to restore ≥75% criteria.
  - **Subject-Wise Breakdown**: Course-level attendance percentages (Data Structures, DBMS, Computer Networks, OS, Software Eng).
  - **Interactive Monthly Calendar**: Visual month-by-month calendar with color-coded day badges (Present, Absent, Late, Weekend).
  - **Apply for Leave**: Submit absence excuses (Medical, Personal, Event) and track faculty approval status.
  - **Official Student Dossier & Printable Slip**: Print-ready attendance certificate.

---

## 🔑 Demo Login Credentials

| Role | Username / ID | Password | Access Capabilities |
| :--- | :--- | :--- | :--- |
| **Faculty / Teacher** | `teacher` | `teach123` | Full administrative controls, marking attendance, student admissions, leave approvals |
| **System Admin** | `admin` | `admin123` | Full admin privileges |
| **Student** | Any Roll # (e.g. `1`, `2`, `3` ... `46`) | `student123` | Student dashboard, subjects, monthly calendar, leave submission, profile slip |

> 💡 *Tip: On the student login tab, you can also use the convenient **"Quick-Select Demo Student"** dropdown to enter any student's portal with 1 click.*

---

## 📊 Percentage & Shortage Logic

- **Cumulative Attendance Rate**:
  $$\text{Attendance \%} = \frac{\text{Present Days} + 0.5 \times \text{Late Days}}{\text{Total Academic Working Days}} \times 100$$
- **Health Indicators**:
  - 🟢 **Safe / Eligible**: $\ge 75\%$
  - 🟡 **Warning**: $65\% - 74\%$
  - 🔴 **Critical Shortage**: $< 65\%$ (Listed automatically on Teacher Shortage Radar & Defaulters Report)

---

## 📁 Project Structure

```
├── index.html       # Single-page application with RBAC screens & dialogs
├── style.css        # Enterprise design system, themes, charts, and mobile layout
├── script.js        # Core logic: RBAC, attendance calculation, calendar, storage
├── students.json    # Initial roster of 46 students with full details
└── README.md        # Documentation and run instructions
```

---

## 💻 How to Run Locally

You can run this project using any local web server or live preview extension:

### Using Node.js:
```bash
# In the project directory, run:
npx serve .
# or
npx http-server . -p 8080
```
Then open your browser at `http://localhost:8080` (or the URL displayed in your terminal).

### Using Python:
```bash
python -m http.server 8080
```

---

## 📤 How to Push to GitHub Manually

To push this repository to your GitHub account:

```bash
# 1. Initialize Git in the project directory
git init

# 2. Stage all project files
git add .

# 3. Commit the changes
git commit -m "Create modern Student Attendance Portal with RBAC, Percentage & Full Details"

# 4. Set branch name to main
git branch -M main

# 5. Link your GitHub repository (replace with your repo URL)
git remote add origin https://github.com/<your-username>/<your-repo-name>.git

# 6. Push to GitHub
git push -u origin main
```
