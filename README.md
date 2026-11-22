# 🏛️ Integrated Tribal Development Agency (ITDA) — Paderu
### Student Attendance Portal & Academic Records System
**Government of Andhra Pradesh • Department of Tribal Welfare**  
*Alluri Sitharama Raju (ASR) District, Andhra Pradesh*

---

A modern, responsive, and dynamic **Student Attendance Management System** customized for the **Paderu ITDA**, featuring the official Government of Andhra Pradesh emblem, complete **Role-Based Access Control (RBAC)**, cumulative attendance percentage calculations, shortage alerts (<75%), subject-wise breakdowns, interactive monthly calendars, and detailed student admissions.

---

## 📰 Institutional Background & Report Context

Based on an administrative report by the *Deccan Chronicle* ([View Source via Google Share](https://share.google/NqrRj5sISUyjkEq0n)):
> **"AP's Largest Populated Paderu ITDA Facing Leadership Vacuum"**  
> Established in **1974 under the Fifth Schedule of the Indian Constitution**, the Paderu ITDA is the largest of Andhra Pradesh's eight ITDAs, serving a population of nearly **7,50,000 (7.5 Lakh) tribal citizens** across **11 scheduled agency mandals** (Paderu, Araku Valley, Ananthagiri, Dumbriguda, Hukumpeta, Pedabayalu, Munchingiputtu, G. Madugula, Chintapalli, G.K. Veedhi, and Koyyuru).

### Role of this Attendance Portal in ITDA Governance:
This portal supports the Paderu ITDA Education and Tribal Welfare divisions by providing:
1. **Daily Attendance Accountability**: Monitoring tribal students across Ashram schools, Post-Matric hostels, and Youth Training Centers (YTCs).
2. **75% Mandatory Attendance Compliance**: Safeguarding scholarship disbursements, mid-day meals, and welfare stipends.
3. **Student Directory & Parent Communication**: Maintaining complete records (father/guardian names, contact details, village/hamlet address) for remote agency areas.

---

## 🚀 Key Features

### 1. 🔐 Role-Based Access Control (RBAC)
- **Faculty / Teacher Portal (`APO Education / ITDA Faculty`)**:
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
  - **Official Student Dossier & Printable Slip**: Print-ready attendance certificate with ITDA Paderu seal.

---

## 🔑 Demo Login Credentials

| Role | Username / ID | Password | Access Capabilities |
| :--- | :--- | :--- | :--- |
| **Faculty / Teacher** | `teacher` | `teach123` | APO (Education) • ITDA Paderu |
| **Project Officer / Admin** | `admin` | `admin123` | Project Officer (I/C) • ITDA Paderu |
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
├── index.html       # Single-page application with RBAC screens, ITDA modal & dialogs
├── style.css        # Enterprise design system, themes, charts, and mobile layout
├── script.js        # Core logic: RBAC, attendance calculation, calendar, storage
├── itda_logo.jpg    # Government of AP emblem & Paderu ITDA banner
├── students.json    # Initial roster of 46 students with full agency details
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
# 1. Initialize Git in the project directory (already initialized)
git add .

# 2. Commit the changes
git commit -m "Update Paderu ITDA logo, institutional background and Deccan Chronicle report context"

# 3. Link your GitHub repository (replace with your repo URL)
git remote add origin https://github.com/<your-username>/<your-repo-name>.git

# 4. Push to GitHub
git push -u origin main
```
