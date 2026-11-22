/**
 * STUDENT ATTENDANCE PORTAL - CORE JAVASCRIPT ENGINE
 * Full Role-Based Access Control (RBAC), Cumulative Percentage Tracking,
 * Multi-subject Analysis, Calendar View, and Comprehensive Student Records.
 */

// Storage Keys
const STORAGE_STUDENTS = "attendance_students_v2";
const STORAGE_ATTENDANCE = "attendance_records_v2";
const STORAGE_LEAVES = "attendance_leaves_v2";
const STORAGE_SESSION = "attendance_session_v2";

// Admin / Faculty Credentials
const FACULTY_CREDS = [
  { username: "teacher", password: "teach123", name: "Prof. R. V. Sharma", role: "APO (Education) • ITDA Paderu" },
  { username: "admin", password: "admin123", name: "Project Officer (I/C)", role: "ITDA Paderu • ASR District" }
];

// App State
let students = [];
let attendance = {}; // { 'YYYY-MM-DD': { 'roll': 'present' | 'absent' | 'late' } }
let leaves = [];
let asrOfficers = [];
let selectedDirectoryLevel = "ALL";
let currentUser = null; // { role: 'teacher' | 'student', data: ... }
let currentCalendarDate = new Date(2026, 9, 1); // Defaults to October 2026 for rich academic data
let selectedRegisterDate = todayDateString();

// ========================================================
// UTILITY FUNCTIONS
// ========================================================
function todayDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDateDisplay(dateStr) {
  if (!dateStr) return "—";
  try {
    const parts = dateStr.split("-");
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

function toast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;
  const item = document.createElement("div");
  item.className = `toast-item ${type}`;
  item.textContent = message;
  container.appendChild(item);
  setTimeout(() => {
    item.style.opacity = "0";
    item.style.transform = "translateY(10px)";
    setTimeout(() => item.remove(), 300);
  }, 3200);
}

// Local Storage Wrappers
function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_STUDENTS, JSON.stringify(students));
    localStorage.setItem(STORAGE_ATTENDANCE, JSON.stringify(attendance));
    localStorage.setItem(STORAGE_LEAVES, JSON.stringify(leaves));
    if (currentUser) {
      localStorage.setItem(STORAGE_SESSION, JSON.stringify(currentUser));
    }
  } catch (e) {
    console.error("Storage save failed:", e);
  }
}

function loadFromStorage() {
  try {
    const s = localStorage.getItem(STORAGE_STUDENTS);
    const a = localStorage.getItem(STORAGE_ATTENDANCE);
    const l = localStorage.getItem(STORAGE_LEAVES);
    const sess = localStorage.getItem(STORAGE_SESSION);

    if (s) students = JSON.parse(s);
    if (a) attendance = JSON.parse(a);
    if (l) leaves = JSON.parse(l);
    if (sess) currentUser = JSON.parse(sess);
  } catch (e) {
    console.error("Storage load error:", e);
  }
}

// ========================================================
// INITIALIZATION & DATA SEEDING
// ========================================================
async function initApp() {
  loadFromStorage();

  // If no students in localStorage, fetch from students.json
  if (!students || students.length === 0) {
    try {
      const res = await fetch("students.json");
      if (res.ok) {
        students = await res.json();
      }
    } catch (e) {
      console.warn("Could not load students.json, initializing empty array:", e);
      students = [];
    }
  }

  // If attendance is empty, seed realistic past dates so students have cumulative % immediately!
  if (!attendance || Object.keys(attendance).length === 0) {
    seedHistoricalAttendance();
  }

  // If leaves are empty, seed a few sample leave requests
  if (!leaves || leaves.length === 0) {
    seedSampleLeaves();
  }

  // Load ASR District Officers Directory
  try {
    const res = await fetch("asr_officers_2026.json");
    if (res.ok) {
      asrOfficers = await res.json();
    }
  } catch (e) {
    console.warn("Could not load asr_officers_2026.json via fetch:", e);
  }
  if (!asrOfficers || asrOfficers.length === 0) {
    asrOfficers = getFallbackAsrOfficers();
  }

  saveToStorage();
  populateQuickStudentDropdown();

  // Check existing session
  if (currentUser) {
    restoreSession();
  } else {
    // Show login page
    document.getElementById("loginPage").classList.remove("hidden");
    document.getElementById("appContainer").classList.add("hidden");
  }

  // Set today date on register picker
  const regDateInput = document.getElementById("registerDateInput");
  if (regDateInput) {
    regDateInput.value = selectedRegisterDate;
  }
  const dateDisplay = document.getElementById("currentDateDisplay");
  if (dateDisplay) {
    dateDisplay.textContent = formatDateDisplay(selectedRegisterDate);
  }
}

/**
 * Generates ~16 academic working days in Oct/Nov 2026 with realistic attendance
 * so all charts, percentages, and calendars look complete on first load.
 */
function seedHistoricalAttendance() {
  attendance = {};
  const seedDates = [
    "2026-10-05", "2026-10-06", "2026-10-07", "2026-10-08", "2026-10-09",
    "2026-10-12", "2026-10-13", "2026-10-14", "2026-10-15", "2026-10-16",
    "2026-10-19", "2026-10-20", "2026-10-21", "2026-10-22", "2026-10-23",
    "2026-10-26", "2026-10-27", "2026-10-28"
  ];

  seedDates.forEach((date, dateIdx) => {
    attendance[date] = {};
    students.forEach((s) => {
      const rollNum = Number(s.rollNumber) || 1;
      // Deterministic pseudo-random attendance pattern per student
      const hash = (rollNum * 17 + dateIdx * 31) % 100;

      // Certain students have high attendance (>85%), some average (~75%), few at risk (<65%)
      if (rollNum === 7 || rollNum === 19 || rollNum === 33 || rollNum === 42) {
        // High absence defaulters to test shortage alerts
        attendance[date][s.rollNumber] = hash < 45 ? "present" : (hash < 60 ? "late" : "absent");
      } else if (rollNum === 10 || rollNum === 24 || rollNum === 38) {
        // Borderline ~72%
        attendance[date][s.rollNumber] = hash < 72 ? "present" : (hash < 82 ? "late" : "absent");
      } else {
        // High attendance students (>88%)
        attendance[date][s.rollNumber] = hash < 88 ? "present" : (hash < 94 ? "late" : "absent");
      }
    });
  });

  // Also seed today's date
  const today = todayDateString();
  if (!attendance[today]) {
    attendance[today] = {};
    students.forEach((s, idx) => {
      if (idx < 38) {
        attendance[today][s.rollNumber] = idx % 9 === 0 ? "absent" : (idx % 14 === 0 ? "late" : "present");
      }
    });
  }
}

function seedSampleLeaves() {
  leaves = [
    {
      id: "LR-101",
      rollNumber: "7",
      studentName: "K. LOKESH KUMAR",
      leaveType: "Medical / Health",
      fromDate: "2026-10-21",
      toDate: "2026-10-22",
      reason: "Viral fever and doctor prescribed 2 days rest.",
      status: "Approved",
      appliedOn: "2026-10-20"
    },
    {
      id: "LR-102",
      rollNumber: "19",
      studentName: "V. SIMHADRI BABU",
      leaveType: "Family / Personal",
      fromDate: "2026-11-25",
      toDate: "2026-11-26",
      reason: "Attending elder brother's wedding ceremony in village.",
      status: "Pending",
      appliedOn: "2026-11-20"
    },
    {
      id: "LR-103",
      rollNumber: "1",
      studentName: "Ch. SHIVA RAJ",
      leaveType: "Academic Event / Sports",
      fromDate: "2026-11-28",
      toDate: "2026-11-29",
      reason: "Selected for Inter-College Smart India Hackathon zonal round.",
      status: "Pending",
      appliedOn: "2026-11-22"
    }
  ];
}

function populateQuickStudentDropdown() {
  const dropdown = document.getElementById("quickStudentDropdown");
  if (!dropdown) return;
  dropdown.innerHTML = '<option value="">-- Choose Demo Student to Quick Fill --</option>';
  students.slice(0, 15).forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.rollNumber;
    opt.textContent = `Roll #${s.rollNumber} - ${s.name} (${s.section || 'Sec-A'})`;
    dropdown.appendChild(opt);
  });
}

function selectDemoStudent(roll) {
  if (!roll) return;
  const rollInput = document.getElementById("studentRollInput");
  const passInput = document.getElementById("studentPassInput");
  if (rollInput) rollInput.value = roll;
  if (passInput) passInput.value = "student123";
}

// ========================================================
// AUTHENTICATION & ROLE SWITCHING (RBAC)
// ========================================================
function switchLoginRole(role) {
  const tabTeacher = document.getElementById("tabTeacher");
  const tabStudent = document.getElementById("tabStudent");
  const teacherForm = document.getElementById("teacherLoginForm");
  const studentForm = document.getElementById("studentLoginForm");
  const errorMsg = document.getElementById("loginError");

  if (errorMsg) errorMsg.textContent = "";

  if (role === "teacher") {
    tabTeacher.classList.add("active");
    tabStudent.classList.remove("active");
    teacherForm.classList.remove("hidden");
    studentForm.classList.add("hidden");
  } else {
    tabTeacher.classList.remove("active");
    tabStudent.classList.add("active");
    teacherForm.classList.add("hidden");
    studentForm.classList.remove("hidden");
  }
}

function handleTeacherLogin(event) {
  event.preventDefault();
  const username = document.getElementById("teacherUser").value.trim();
  const password = document.getElementById("teacherPass").value;
  const errorMsg = document.getElementById("loginError");

  const match = FACULTY_CREDS.find(c => c.username.toLowerCase() === username.toLowerCase() && c.password === password);

  if (!match) {
    if (errorMsg) errorMsg.textContent = "Invalid faculty credentials. Demo: teacher / teach123";
    return;
  }

  currentUser = {
    role: "teacher",
    username: match.username,
    displayName: match.name,
    designation: match.role
  };

  saveToStorage();
  loginSuccess();
}

function handleStudentLogin(event) {
  event.preventDefault();
  const roll = document.getElementById("studentRollInput").value.trim();
  const password = document.getElementById("studentPassInput").value.trim();
  const errorMsg = document.getElementById("loginError");

  const student = students.find(s => String(s.rollNumber).toLowerCase() === roll.toLowerCase());

  if (!student) {
    if (errorMsg) errorMsg.textContent = `No student found with Roll Number "${roll}".`;
    return;
  }

  // Check password (default "student123" or student.password)
  const validPass = student.password || "student123";
  if (password !== validPass && password !== "student123") {
    if (errorMsg) errorMsg.textContent = "Incorrect password. Demo password is: student123";
    return;
  }

  currentUser = {
    role: "student",
    rollNumber: student.rollNumber,
    displayName: student.name,
    studentData: student
  };

  saveToStorage();
  loginSuccess();
}

function loginSuccess() {
  document.getElementById("loginPage").classList.add("hidden");
  document.getElementById("appContainer").classList.remove("hidden");

  setupUserShell();

  if (currentUser.role === "teacher") {
    navigateTo("teacher-dashboard");
    toast(`Welcome, ${currentUser.displayName}!`, "success");
  } else {
    navigateTo("student-dashboard");
    toast(`Welcome back, ${currentUser.displayName}!`, "success");
  }
}

function restoreSession() {
  document.getElementById("loginPage").classList.add("hidden");
  document.getElementById("appContainer").classList.remove("hidden");
  setupUserShell();

  if (currentUser.role === "teacher") {
    navigateTo("teacher-dashboard");
  } else {
    // Refresh student data in case it was edited by teacher
    const freshData = students.find(s => s.rollNumber === currentUser.rollNumber);
    if (freshData) currentUser.studentData = freshData;
    navigateTo("student-dashboard");
  }
}

function setupUserShell() {
  const teacherNav = document.getElementById("teacherNav");
  const studentNav = document.getElementById("studentNav");
  const sidebarAvatar = document.getElementById("sidebarAvatar");
  const sidebarUserName = document.getElementById("sidebarUserName");
  const sidebarUserSub = document.getElementById("sidebarUserSub");
  const sidebarRolePill = document.getElementById("sidebarRolePill");
  const topbarRoleBadge = document.getElementById("roleBadgeText");
  const teacherTopbarActions = document.getElementById("teacherTopbarActions");

  if (currentUser.role === "teacher") {
    teacherNav.classList.remove("hidden");
    studentNav.classList.add("hidden");
    sidebarRolePill.textContent = "Faculty";
    sidebarAvatar.textContent = "F";
    sidebarAvatar.style.background = "var(--primary)";
    sidebarUserName.textContent = currentUser.displayName;
    sidebarUserSub.textContent = currentUser.designation || "ITDA Paderu • ASR District";
    topbarRoleBadge.textContent = "Faculty Admin";
    if (teacherTopbarActions) teacherTopbarActions.classList.remove("hidden");
    updatePendingLeavesBadge();
  } else {
    teacherNav.classList.add("hidden");
    studentNav.classList.remove("hidden");
    sidebarRolePill.textContent = "Student";
    sidebarAvatar.textContent = (currentUser.displayName || "S").charAt(0).toUpperCase();
    sidebarAvatar.style.background = "var(--accent-purple)";
    sidebarUserName.textContent = currentUser.displayName;
    sidebarUserSub.textContent = `Roll No: ${currentUser.rollNumber} • ITDA Paderu`;
    topbarRoleBadge.textContent = `Student #${currentUser.rollNumber}`;
    if (teacherTopbarActions) teacherTopbarActions.classList.add("hidden");
  }
}

// ITDA Paderu Info Modal Handlers
function openItdaInfoModal() {
  const modal = document.getElementById("itdaInfoModal");
  if (modal) modal.showModal();
}

function closeItdaInfoModal() {
  const modal = document.getElementById("itdaInfoModal");
  if (modal) modal.close();
}

function handleLogout() {
  currentUser = null;
  localStorage.removeItem(STORAGE_SESSION);
  document.getElementById("appContainer").classList.add("hidden");
  document.getElementById("loginPage").classList.remove("hidden");
  document.getElementById("teacherPass").value = "";
  document.getElementById("studentPassInput").value = "student123";
  toast("You have signed out successfully.", "info");
}

function toggleSidebar(open) {
  const sidebar = document.getElementById("appSidebar");
  if (open) {
    sidebar.classList.add("mobile-open");
  } else {
    sidebar.classList.remove("mobile-open");
  }
}

// ========================================================
// NAVIGATION & PAGE ROUTING
// ========================================================
function navigateTo(pageId) {
  toggleSidebar(false);

  // Hide all pages
  document.querySelectorAll(".content-view").forEach(p => p.classList.add("hidden"));
  document.querySelectorAll(".nav-item").forEach(btn => btn.classList.remove("active"));

  const targetPage = document.getElementById(`page-${pageId}`);
  if (targetPage) targetPage.classList.remove("hidden");

  // Highlight active nav button
  const activeBtn = document.querySelector(`.nav-item[data-page="${pageId}"]`);
  if (activeBtn) activeBtn.classList.add("active");

  const pageTitle = document.getElementById("pageTitle");
  const pageSubtitle = document.getElementById("pageSubtitle");

  // Title and render page data
  switch (pageId) {
    case "teacher-dashboard":
      pageTitle.textContent = "Attendance Dashboard";
      pageSubtitle.textContent = "Real-time class analytics and student batch metrics";
      renderTeacherDashboard();
      break;
    case "teacher-register":
      pageTitle.textContent = "Daily Attendance Register";
      pageSubtitle.textContent = "Mark attendance and review individual student percentages";
      renderAttendanceRegister();
      break;
    case "teacher-students":
      pageTitle.textContent = "Students Directory";
      pageSubtitle.textContent = "Comprehensive student records, profile editing, and admissions";
      renderStudentsDirectory();
      break;
    case "teacher-leaves":
      pageTitle.textContent = "Leave Applications";
      pageSubtitle.textContent = "Review and approve student absence requests";
      renderTeacherLeaves();
      break;
    case "teacher-analytics":
      pageTitle.textContent = "Attendance Shortage & Reports";
      pageSubtitle.textContent = "Identify students with attendance below mandatory 75%";
      renderTeacherAnalytics();
      break;
    case "asr-directory":
      pageTitle.textContent = "ASR District & ITDA Directory (2026)";
      pageSubtitle.textContent = "Official Administrative Contacts: State • District (Paderu HQ) • ITDA • Revenue Divisions • 11 Agency Mandals • Grama Panchayats & Villages";
      renderAsrDirectory();
      break;

    // Student Views
    case "student-dashboard":
      pageTitle.textContent = "My Attendance Hub";
      pageSubtitle.textContent = "Your cumulative attendance percentage and semester status";
      renderStudentDashboard();
      break;
    case "student-subjects":
      pageTitle.textContent = "Subject-Wise Breakdown";
      pageSubtitle.textContent = "Class attendance and shortage risk by course";
      renderStudentSubjects();
      break;
    case "student-calendar":
      pageTitle.textContent = "Attendance Calendar";
      pageSubtitle.textContent = "Monthly attendance timeline and history";
      renderStudentCalendar();
      break;
    case "student-leaves":
      pageTitle.textContent = "Leave Applications";
      pageSubtitle.textContent = "Apply for medical or academic leave";
      renderStudentLeaves();
      break;
    case "student-profile":
      pageTitle.textContent = "Official Student Dossier";
      pageSubtitle.textContent = "Printable attendance certificate and student credentials";
      renderStudentProfile();
      break;
  }
}

// ========================================================
// CORE ATTENDANCE CALCULATION ENGINE
// ========================================================
/**
 * Computes individual student attendance stats across all dates:
 * - totalDays: total dates where attendance was recorded for this student
 * - presentDays, absentDays, lateDays
 * - cumulativePercentage: (present + 0.5*late) / totalDays * 100
 * - status: 'SAFE' (>=75%), 'WARNING' (65-74%), 'CRITICAL' (<65%)
 */
function getStudentAttendanceStats(rollNumber) {
  const dates = Object.keys(attendance);
  let totalDays = 0;
  let presentDays = 0;
  let absentDays = 0;
  let lateDays = 0;

  dates.forEach(date => {
    const record = attendance[date];
    if (record && record[rollNumber] !== undefined) {
      const status = record[rollNumber];
      totalDays++;
      if (status === "present") presentDays++;
      else if (status === "absent") absentDays++;
      else if (status === "late") lateDays++;
    }
  });

  // Calculate percentage (late counts as half presence or full; standard academic formula: present + 0.5*late)
  const effectivePresent = presentDays + (lateDays * 0.5);
  const percentage = totalDays > 0 ? Math.round((effectivePresent / totalDays) * 100) : 100;

  let riskCategory = "SAFE";
  if (percentage < 65) riskCategory = "CRITICAL";
  else if (percentage < 75) riskCategory = "WARNING";

  // Calculate classes required to reach 75% or classes safe to miss
  let advice = "";
  if (percentage >= 75) {
    // How many more classes can the student miss and still stay >= 75%?
    // (effectivePresent) / (totalDays + x) >= 0.75 => totalDays + x <= effectivePresent / 0.75
    const safeMiss = Math.floor((effectivePresent / 0.75) - totalDays);
    advice = safeMiss > 0
      ? `You can safely miss up to <b>${safeMiss}</b> more classes and remain above 75%.`
      : `Your attendance is just on the 75% boundary! Don't miss the next class.`;
  } else {
    // How many consecutive classes must the student attend to reach 75%?
    // (effectivePresent + y) / (totalDays + y) >= 0.75 => effectivePresent + y >= 0.75*totalDays + 0.75*y
    // 0.25*y >= 0.75*totalDays - effectivePresent => y >= (0.75*totalDays - effectivePresent) / 0.25
    const needed = Math.ceil((0.75 * totalDays - effectivePresent) / 0.25);
    advice = `You need to attend the next <b>${Math.max(1, needed)}</b> consecutive classes to reach the mandatory 75% criteria.`;
  }

  return {
    totalDays,
    presentDays,
    absentDays,
    lateDays,
    percentage,
    riskCategory,
    advice
  };
}

// ========================================================
// TEACHER VIEWS IMPLEMENTATION
// ========================================================
function renderTeacherDashboard() {
  const total = students.length;
  const today = todayDateString();
  const todayRecord = attendance[today] || {};

  let present = 0;
  let absent = 0;
  let late = 0;

  students.forEach(s => {
    const st = todayRecord[s.rollNumber];
    if (st === "present") present++;
    else if (st === "absent") absent++;
    else if (st === "late") late++;
  });

  const unmarked = Math.max(0, total - present - absent - late);
  const presentPct = total ? Math.round((present / total) * 100) : 0;
  const absentPct = total ? Math.round((absent / total) * 100) : 0;

  // Calculate overall batch average across all days
  let sumPercentages = 0;
  let shortageCount = 0;
  const defaulters = [];

  students.forEach(s => {
    const stat = getStudentAttendanceStats(s.rollNumber);
    sumPercentages += stat.percentage;
    if (stat.percentage < 75) {
      shortageCount++;
      defaulters.push({ student: s, stat });
    }
  });

  const batchAvg = total ? Math.round(sumPercentages / total) : 0;

  // Update KPI Cards
  document.getElementById("kpiTotalStudents").textContent = total;
  document.getElementById("kpiPresentCount").textContent = present;
  document.getElementById("kpiPresentPercent").textContent = `${presentPct}% of registered strength`;
  document.getElementById("kpiAbsentCount").textContent = absent;
  document.getElementById("kpiAbsentPercent").textContent = `${absentPct}% absent today`;
  document.getElementById("kpiOverallAvg").textContent = `${batchAvg}%`;
  document.getElementById("kpiOverallBar").style.width = `${batchAvg}%`;

  // Update Donut Chart
  document.getElementById("donutDateLabel").textContent = formatDateDisplay(today);
  document.getElementById("donutMainPercent").textContent = `${presentPct}%`;
  document.getElementById("chartCountPresent").textContent = present;
  document.getElementById("chartCountAbsent").textContent = absent;
  document.getElementById("chartCountLate").textContent = late;
  document.getElementById("chartCountUnmarked").textContent = unmarked;

  const degPresent = (present / Math.max(total, 1)) * 360;
  const degAbsent = (absent / Math.max(total, 1)) * 360;
  const degLate = (late / Math.max(total, 1)) * 360;

  const donut = document.getElementById("todayDonutChart");
  if (donut) {
    donut.style.setProperty("--deg-present", `${degPresent}deg`);
    donut.style.setProperty("--deg-absent", `${degAbsent}deg`);
    donut.style.setProperty("--deg-late", `${degLate}deg`);
  }

  // Update Shortage Radar
  const badgeCount = document.getElementById("shortageBadgeCount");
  if (badgeCount) badgeCount.textContent = `${shortageCount} Defaulters`;

  const shortageContainer = document.getElementById("shortageAlertList");
  if (shortageContainer) {
    shortageContainer.innerHTML = "";
    if (defaulters.length === 0) {
      shortageContainer.innerHTML = '<p class="text-muted text-sm" style="padding: 16px;">All students currently meet the 75% attendance threshold! 🎉</p>';
    } else {
      defaulters.slice(0, 5).forEach(({ student, stat }) => {
        const item = document.createElement("div");
        item.className = "shortage-item";
        item.innerHTML = `
          <div class="shortage-info">
            <strong>${student.name} (Roll #${student.rollNumber})</strong>
            <span>${student.className} • ${student.section || 'Sec-A'} • Attended: ${stat.presentDays}/${stat.totalDays} days</span>
          </div>
          <span class="shortage-badge">${stat.percentage}%</span>
        `;
        shortageContainer.appendChild(item);
      });
    }
  }

  // Update Recent Dates Grid
  const historyGrid = document.getElementById("dashboardHistoryGrid");
  if (historyGrid) {
    historyGrid.innerHTML = "";
    const dates = Object.keys(attendance).sort().reverse().slice(0, 6);
    dates.forEach(d => {
      const rec = attendance[d] || {};
      const p = Object.values(rec).filter(v => v === "present").length;
      const card = document.createElement("div");
      card.className = "date-history-card";
      card.innerHTML = `
        <strong>${formatDateDisplay(d)}</strong>
        <span>${p} Present • ${(total - p)} Absent</span>
      `;
      card.onclick = () => {
        selectedRegisterDate = d;
        const regInput = document.getElementById("registerDateInput");
        if (regInput) regInput.value = d;
        navigateTo("teacher-register");
      };
      historyGrid.appendChild(card);
    });
  }
}

function handleRegisterDateChange() {
  const regDateInput = document.getElementById("registerDateInput");
  if (regDateInput && regDateInput.value) {
    selectedRegisterDate = regDateInput.value;
    const dateDisplay = document.getElementById("currentDateDisplay");
    if (dateDisplay) dateDisplay.textContent = formatDateDisplay(selectedRegisterDate);
    renderAttendanceRegister();
  }
}

function renderAttendanceRegister() {
  const tbody = document.getElementById("attendanceRegisterTbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  const sectionFilter = document.getElementById("registerSectionFilter")?.value || "ALL";
  const riskFilter = document.getElementById("registerRiskFilter")?.value || "ALL";
  const searchQuery = document.getElementById("registerSearchInput")?.value.trim().toLowerCase() || "";

  const dateRecord = attendance[selectedRegisterDate] || {};

  let presentCount = 0;
  let absentCount = 0;
  let lateCount = 0;

  const filtered = students.filter(s => {
    // Section filter
    if (sectionFilter !== "ALL" && s.section !== sectionFilter) return false;

    // Search query
    if (searchQuery) {
      const matchRoll = String(s.rollNumber).toLowerCase().includes(searchQuery);
      const matchName = String(s.name).toLowerCase().includes(searchQuery);
      const matchVillage = String(s.village || "").toLowerCase().includes(searchQuery);
      if (!matchRoll && !matchName && !matchVillage) return false;
    }

    // Risk / Percentage filter
    const stat = getStudentAttendanceStats(s.rollNumber);
    if (riskFilter === "SHORTAGE" && stat.percentage >= 75) return false;
    if (riskFilter === "SAFE" && stat.percentage < 75) return false;
    if (riskFilter === "EXCELLENT" && stat.percentage < 90) return false;

    return true;
  });

  // Calculate counts on current filtered set
  students.forEach(s => {
    const st = dateRecord[s.rollNumber];
    if (st === "present") presentCount++;
    else if (st === "absent") absentCount++;
    else if (st === "late") lateCount++;
  });

  document.getElementById("registerFilteredCount").textContent = filtered.length;
  document.getElementById("registerPresentTodayCount").textContent = presentCount;
  document.getElementById("registerAbsentTodayCount").textContent = absentCount;
  document.getElementById("registerLateTodayCount").textContent = lateCount;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 32px; color: var(--text-muted);">No students match the current filter criteria.</td></tr>`;
    return;
  }

  filtered.forEach(s => {
    const stat = getStudentAttendanceStats(s.rollNumber);
    const todayStatus = dateRecord[s.rollNumber] || "unmarked";

    const tr = document.createElement("tr");

    // Percentage chip class
    let chipClass = "safe";
    if (stat.percentage < 65) chipClass = "danger";
    else if (stat.percentage < 75) chipClass = "warning";

    // Today status badge
    let statusBadge = '<span class="badge badge-subtle">Unmarked</span>';
    if (todayStatus === "present") statusBadge = '<span class="badge badge-success">✓ Present</span>';
    else if (todayStatus === "absent") statusBadge = '<span class="badge badge-danger">✕ Absent</span>';
    else if (todayStatus === "late") statusBadge = '<span class="badge badge-warning">⏱ Late</span>';

    tr.innerHTML = `
      <td><span class="user-avatar" style="width:28px; height:28px; font-size:11px;">#${s.rollNumber}</span></td>
      <td>
        <div class="student-meta-cell">
          <div>
            <div class="student-table-name">${s.name}</div>
            <div class="student-table-sub">Father: ${s.fatherName || '—'} • ${s.village || 'AP'}</div>
          </div>
        </div>
      </td>
      <td><span class="badge badge-subtle">${s.section || 'Sec-A'}</span></td>
      <td>
        <span class="percent-chip ${chipClass}">
          ${stat.percentage}%
        </span>
      </td>
      <td>${statusBadge}</td>
      <td style="text-align: center;">
        <div class="attendance-toggle-group">
          <button type="button" class="att-btn btn-p ${todayStatus === 'present' ? 'selected' : ''}" onclick="markStudentAttendance('${s.rollNumber}', 'present')">✓ P</button>
          <button type="button" class="att-btn btn-a ${todayStatus === 'absent' ? 'selected' : ''}" onclick="markStudentAttendance('${s.rollNumber}', 'absent')">✕ A</button>
          <button type="button" class="att-btn btn-l ${todayStatus === 'late' ? 'selected' : ''}" onclick="markStudentAttendance('${s.rollNumber}', 'late')">⏱ L</button>
        </div>
      </td>
      <td style="text-align: center;">
        <button class="btn btn-sm btn-outline" title="View Full Dossier" onclick="openDossierModal('${s.rollNumber}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
        </button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function markStudentAttendance(rollNumber, status) {
  if (!attendance[selectedRegisterDate]) {
    attendance[selectedRegisterDate] = {};
  }
  attendance[selectedRegisterDate][rollNumber] = status;
  saveToStorage();
  renderAttendanceRegister();
}

function bulkMarkAll(status) {
  if (!attendance[selectedRegisterDate]) {
    attendance[selectedRegisterDate] = {};
  }

  const sectionFilter = document.getElementById("registerSectionFilter")?.value || "ALL";

  students.forEach(s => {
    if (sectionFilter === "ALL" || s.section === sectionFilter) {
      attendance[selectedRegisterDate][s.rollNumber] = status;
    }
  });

  saveToStorage();
  renderAttendanceRegister();
  toast(`Marked all visible students as ${status.toUpperCase()} for ${formatDateDisplay(selectedRegisterDate)}!`, "success");
}

function resetCurrentDateAttendance() {
  if (!confirm(`Are you sure you want to clear all attendance marks for ${formatDateDisplay(selectedRegisterDate)}?`)) {
    return;
  }
  delete attendance[selectedRegisterDate];
  saveToStorage();
  renderAttendanceRegister();
  toast("Attendance for selected date has been cleared.", "info");
}

// ========================================================
// STUDENTS DIRECTORY & MANAGEMENT
// ========================================================
function renderStudentsDirectory() {
  const tbody = document.getElementById("directoryTableTbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  const query = document.getElementById("directorySearchInput")?.value.trim().toLowerCase() || "";
  const sectionFilter = document.getElementById("directorySectionFilter")?.value || "ALL";
  const sortBy = document.getElementById("directorySortSelect")?.value || "roll-asc";

  let list = [...students];

  // Filtering
  list = list.filter(s => {
    if (sectionFilter !== "ALL" && s.section !== sectionFilter) return false;
    if (query) {
      const matchRoll = String(s.rollNumber).toLowerCase().includes(query);
      const matchName = String(s.name).toLowerCase().includes(query);
      const matchEmail = String(s.email || "").toLowerCase().includes(query);
      const matchFather = String(s.fatherName || "").toLowerCase().includes(query);
      const matchVillage = String(s.village || "").toLowerCase().includes(query);
      if (!matchRoll && !matchName && !matchEmail && !matchFather && !matchVillage) return false;
    }
    return true;
  });

  // Sorting
  list.sort((a, b) => {
    if (sortBy === "roll-asc") return Number(a.rollNumber) - Number(b.rollNumber);
    if (sortBy === "roll-desc") return Number(b.rollNumber) - Number(a.rollNumber);
    if (sortBy === "name-asc") return a.name.localeCompare(b.name);
    if (sortBy === "percent-asc") {
      return getStudentAttendanceStats(a.rollNumber).percentage - getStudentAttendanceStats(b.rollNumber).percentage;
    }
    if (sortBy === "percent-desc") {
      return getStudentAttendanceStats(b.rollNumber).percentage - getStudentAttendanceStats(a.rollNumber).percentage;
    }
    return 0;
  });

  document.getElementById("directoryCountLabel").textContent = `Showing ${list.length} of ${students.length} students`;

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted);">No student records found.</td></tr>`;
    return;
  }

  list.forEach(s => {
    const stat = getStudentAttendanceStats(s.rollNumber);
    let chipClass = "safe";
    if (stat.percentage < 65) chipClass = "danger";
    else if (stat.percentage < 75) chipClass = "warning";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><b>#${s.rollNumber}</b></td>
      <td>
        <div class="student-meta-cell">
          <div class="student-table-avatar">${s.name.charAt(0)}</div>
          <div>
            <div class="student-table-name">${s.name}</div>
            <div class="student-table-sub">${s.email || '—'}</div>
          </div>
        </div>
      </td>
      <td>
        <div>${s.className || 'B.Tech CSE'}</div>
        <span class="badge badge-subtle">${s.section || 'Sec-A'}</span>
      </td>
      <td>
        <div>${s.phone || '—'}</div>
        <div class="student-table-sub">${s.village || 'Andhra Pradesh'}</div>
      </td>
      <td>${s.joiningDate || '—'}</td>
      <td>
        <span class="percent-chip ${chipClass}">${stat.percentage}%</span>
      </td>
      <td style="text-align: center;">
        <div style="display:flex; gap:6px; justify-content:center;">
          <button class="btn btn-sm btn-outline" title="Full Dossier" onclick="openDossierModal('${s.rollNumber}')">👁</button>
          <button class="btn btn-sm btn-outline" title="Edit Student Details" onclick="openEditModal('${s.rollNumber}')">✏️</button>
          <button class="btn btn-sm btn-ghost-danger" title="Remove Student" onclick="deleteStudent('${s.rollNumber}')">🗑</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

// ========================================================
// ADMISSION MODAL (ADD NEW STUDENT WITH ALL DETAILS)
// ========================================================
function openAdmissionModal() {
  const modal = document.getElementById("newStudentModal");
  const form = document.getElementById("newStudentForm");
  form.reset();

  // Auto-calculate next available roll number
  const rolls = students.map(s => Number(s.rollNumber)).filter(n => Number.isFinite(n));
  const nextRoll = rolls.length > 0 ? Math.max(...rolls) + 1 : 1;

  document.getElementById("admissionRoll").value = String(nextRoll);
  document.getElementById("admissionJoiningDate").value = todayDateString();
  document.getElementById("admissionPassword").value = "student123";

  modal.showModal();
}

function closeAdmissionModal() {
  document.getElementById("newStudentModal").close();
}

function handleSaveNewStudent(event) {
  event.preventDefault();

  const roll = document.getElementById("admissionRoll").value.trim();
  const name = document.getElementById("admissionName").value.trim();

  // Check unique roll number
  if (students.some(s => String(s.rollNumber).toLowerCase() === roll.toLowerCase())) {
    toast(`Roll number "${roll}" already exists! Please use a unique roll number.`, "danger");
    return;
  }

  const newStudent = {
    rollNumber: roll,
    name: name,
    className: document.getElementById("admissionClass").value.trim() || "B.Tech Computer Science",
    section: document.getElementById("admissionSection").value || "Section A",
    joiningDate: formatDateDisplay(document.getElementById("admissionJoiningDate").value),
    email: document.getElementById("admissionEmail").value.trim(),
    phone: document.getElementById("admissionPhone").value.trim(),
    dob: document.getElementById("admissionDob").value,
    bloodGroup: document.getElementById("admissionBlood").value,
    village: document.getElementById("admissionVillage").value.trim(),
    fatherName: document.getElementById("admissionFather").value.trim() || `Guardian of ${name}`,
    parentContact: document.getElementById("admissionParentPhone").value.trim(),
    aadhaar: document.getElementById("admissionAadhaar").value.trim() || `XXXX-XXXX-${String(1000 + Number(roll))}`,
    bankAccount: document.getElementById("admissionBank").value.trim() || `SBIN00${String(45600 + Number(roll))}`,
    password: document.getElementById("admissionPassword").value.trim() || "student123"
  };

  students.push(newStudent);
  students.sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber));

  // Initialize attendance for today as present
  const today = todayDateString();
  if (!attendance[today]) attendance[today] = {};
  attendance[today][roll] = "present";

  saveToStorage();
  populateQuickStudentDropdown();
  closeAdmissionModal();

  renderStudentsDirectory();
  renderAttendanceRegister();
  renderTeacherDashboard();

  toast(`Student "${name}" (Roll #${roll}) admitted successfully!`, "success");
}

// ========================================================
// EDIT STUDENT PROFILE MODAL
// ========================================================
function openEditModal(rollNumber) {
  const student = students.find(s => s.rollNumber === rollNumber);
  if (!student) return;

  document.getElementById("editOriginalRoll").value = student.rollNumber;
  document.getElementById("editRoll").value = student.rollNumber;
  document.getElementById("editName").value = student.name;
  document.getElementById("editClass").value = student.className || "B.Tech Computer Science";
  document.getElementById("editSection").value = student.section || "Section A";
  document.getElementById("editJoiningDate").value = student.joiningDate || "";
  document.getElementById("editEmail").value = student.email || "";
  document.getElementById("editPhone").value = student.phone || "";
  document.getElementById("editBlood").value = student.bloodGroup || "O+";
  document.getElementById("editFather").value = student.fatherName || "";
  document.getElementById("editParentPhone").value = student.parentContact || "";
  document.getElementById("editVillage").value = student.village || "";
  document.getElementById("editAadhaar").value = student.aadhaar || "";
  document.getElementById("editBank").value = student.bankAccount || "";
  document.getElementById("editPassword").value = student.password || "student123";

  document.getElementById("editStudentModalSubtitle").textContent = `Editing records for ${student.name} (#${student.rollNumber})`;
  document.getElementById("editStudentModal").showModal();
}

function closeEditModal() {
  document.getElementById("editStudentModal").close();
}

function handleSaveEditedStudent(event) {
  event.preventDefault();

  const roll = document.getElementById("editOriginalRoll").value;
  const idx = students.findIndex(s => s.rollNumber === roll);
  if (idx === -1) return;

  students[idx].name = document.getElementById("editName").value.trim();
  students[idx].className = document.getElementById("editClass").value.trim();
  students[idx].section = document.getElementById("editSection").value;
  students[idx].joiningDate = document.getElementById("editJoiningDate").value.trim();
  students[idx].email = document.getElementById("editEmail").value.trim();
  students[idx].phone = document.getElementById("editPhone").value.trim();
  students[idx].bloodGroup = document.getElementById("editBlood").value.trim();
  students[idx].fatherName = document.getElementById("editFather").value.trim();
  students[idx].parentContact = document.getElementById("editParentPhone").value.trim();
  students[idx].village = document.getElementById("editVillage").value.trim();
  students[idx].aadhaar = document.getElementById("editAadhaar").value.trim();
  students[idx].bankAccount = document.getElementById("editBank").value.trim();
  students[idx].password = document.getElementById("editPassword").value.trim();

  saveToStorage();
  closeEditModal();

  renderStudentsDirectory();
  renderAttendanceRegister();
  renderTeacherDashboard();

  toast(`Updated student details for ${students[idx].name}!`, "success");
}

function deleteStudent(rollNumber) {
  const student = students.find(s => s.rollNumber === rollNumber);
  if (!student) return;

  if (!confirm(`Are you sure you want to remove student "${student.name}" (Roll #${student.rollNumber})? This cannot be undone.`)) {
    return;
  }

  students = students.filter(s => s.rollNumber !== rollNumber);

  // Clean from attendance records
  Object.keys(attendance).forEach(d => {
    delete attendance[d][rollNumber];
  });

  saveToStorage();
  populateQuickStudentDropdown();
  renderStudentsDirectory();
  renderAttendanceRegister();
  renderTeacherDashboard();

  toast(`Student ${student.name} was removed from the registry.`, "info");
}

// ========================================================
// STUDENT DOSSIER MODAL
// ========================================================
function openDossierModal(rollNumber) {
  const student = students.find(s => s.rollNumber === rollNumber);
  if (!student) return;

  const stat = getStudentAttendanceStats(rollNumber);
  const modal = document.getElementById("studentDossierModal");
  const content = document.getElementById("dossierModalContent");

  document.getElementById("dossierModalTitle").textContent = `${student.name} • Roll #${student.rollNumber}`;
  document.getElementById("dossierModalSubtitle").textContent = `${student.className || 'B.Tech CSE'} • ${student.section || 'Sec-A'}`;

  // Build chronological history rows
  const dates = Object.keys(attendance).sort().reverse();
  let historyHtml = "";

  dates.forEach(d => {
    const status = attendance[d][rollNumber] || "unmarked";
    let badge = '<span class="badge badge-subtle">Unmarked</span>';
    if (status === "present") badge = '<span class="badge badge-success">Present</span>';
    else if (status === "absent") badge = '<span class="badge badge-danger">Absent</span>';
    else if (status === "late") badge = '<span class="badge badge-warning">Late</span>';

    historyHtml += `
      <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 12px; background:var(--bg-subtle); border-radius:6px; margin-bottom:6px; font-size:12px;">
        <span>${formatDateDisplay(d)}</span>
        ${badge}
      </div>
    `;
  });

  content.innerHTML = `
    <div style="display:grid; grid-template-columns: 2fr 1fr; gap:20px;">
      <div>
        <div class="modal-section-title">Academic & Contact Information</div>
        <div class="profile-fields-list">
          <div class="profile-field-item"><label>Full Name</label><span>${student.name}</span></div>
          <div class="profile-field-item"><label>Roll Number</label><span>#${student.rollNumber}</span></div>
          <div class="profile-field-item"><label>Class / Program</label><span>${student.className}</span></div>
          <div class="profile-field-item"><label>Section</label><span>${student.section || 'Sec-A'}</span></div>
          <div class="profile-field-item"><label>Student Email</label><span>${student.email || '—'}</span></div>
          <div class="profile-field-item"><label>Phone Number</label><span>${student.phone || '—'}</span></div>
          <div class="profile-field-item"><label>Admission Date</label><span>${student.joiningDate || '—'}</span></div>
          <div class="profile-field-item"><label>Blood Group</label><span>${student.bloodGroup || 'O+'}</span></div>
          <div class="profile-field-item"><label>Father / Guardian</label><span>${student.fatherName || '—'}</span></div>
          <div class="profile-field-item"><label>Parent Contact</label><span>${student.parentContact || '—'}</span></div>
          <div class="profile-field-item"><label>Hometown / Village</label><span>${student.village || '—'}</span></div>
          <div class="profile-field-item"><label>Portal Password</label><span>${student.password || 'student123'}</span></div>
        </div>
      </div>

      <div>
        <div class="modal-section-title">Attendance Metrics</div>
        <div style="text-align:center; padding:16px; background:var(--bg-subtle); border-radius:12px; margin-bottom:14px;">
          <strong style="font-size:36px; color: ${stat.percentage >= 75 ? 'var(--success)' : 'var(--danger)'};">${stat.percentage}%</strong>
          <p style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">Cumulative Attendance Rate</p>
        </div>

        <div style="display:flex; flex-direction:column; gap:6px; font-size:12.5px; margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between;"><span>Total Classes:</span> <b>${stat.totalDays}</b></div>
          <div style="display:flex; justify-content:space-between;"><span>Classes Attended:</span> <b style="color:var(--success);">${stat.presentDays}</b></div>
          <div style="display:flex; justify-content:space-between;"><span>Classes Absent:</span> <b style="color:var(--danger);">${stat.absentDays}</b></div>
          <div style="display:flex; justify-content:space-between;"><span>Late Marks:</span> <b style="color:var(--warning);">${stat.lateDays}</b></div>
        </div>

        <div class="modal-section-title">Recent Marked Log</div>
        <div style="max-height: 180px; overflow-y: auto;">
          ${historyHtml}
        </div>
      </div>
    </div>
  `;

  modal.showModal();
}

function closeDossierModal() {
  document.getElementById("studentDossierModal").close();
}

// ========================================================
// TEACHER LEAVE MANAGEMENT
// ========================================================
function updatePendingLeavesBadge() {
  const pendingCount = leaves.filter(l => l.status === "Pending").length;
  const badge = document.getElementById("leavePendingCounter");
  if (badge) {
    badge.textContent = pendingCount;
    badge.style.display = pendingCount > 0 ? "inline-block" : "none";
  }
}

function renderTeacherLeaves(statusFilter = "ALL") {
  const tbody = document.getElementById("leavesTableTbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  const list = leaves.filter(l => statusFilter === "ALL" || l.status === statusFilter);

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted);">No leave requests found for this filter.</td></tr>`;
    return;
  }

  list.forEach(l => {
    let statusBadge = `<span class="badge badge-warning">Pending Review</span>`;
    if (l.status === "Approved") statusBadge = `<span class="badge badge-success">✓ Approved</span>`;
    else if (l.status === "Rejected") statusBadge = `<span class="badge badge-danger">✕ Rejected</span>`;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><b>${l.id}</b></td>
      <td>
        <div class="student-table-name">${l.studentName}</div>
        <div class="student-table-sub">Roll #${l.rollNumber}</div>
      </td>
      <td><span class="badge badge-subtle">${l.leaveType}</span></td>
      <td>
        <div>${formatDateDisplay(l.fromDate)} to ${formatDateDisplay(l.toDate)}</div>
      </td>
      <td>
        <div style="max-width: 280px; font-size:12px; line-height:1.4;">${l.reason}</div>
      </td>
      <td>${statusBadge}</td>
      <td style="text-align: center;">
        ${l.status === 'Pending' ? `
          <div style="display:flex; gap:6px; justify-content:center;">
            <button class="btn btn-sm btn-outline-success" onclick="decideLeave('${l.id}', 'Approved')">Approve</button>
            <button class="btn btn-sm btn-outline-danger" onclick="decideLeave('${l.id}', 'Rejected')">Reject</button>
          </div>
        ` : `<span class="text-muted text-sm">${l.status}</span>`}
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function filterLeaveRequests(status, element) {
  document.querySelectorAll(".filter-tabs .filter-pill").forEach(p => p.classList.remove("active"));
  if (element) element.classList.add("active");
  renderTeacherLeaves(status);
}

function decideLeave(leaveId, decision) {
  const target = leaves.find(l => l.id === leaveId);
  if (!target) return;
  target.status = decision;
  saveToStorage();
  updatePendingLeavesBadge();
  renderTeacherLeaves();
  toast(`Leave request ${leaveId} was ${decision.toLowerCase()}!`, "info");
}

// ========================================================
// TEACHER ANALYTICS & DEFULTERS
// ========================================================
function renderTeacherAnalytics() {
  let safeCount = 0;
  let warningCount = 0;
  let criticalCount = 0;
  const defaulters = [];

  students.forEach(s => {
    const stat = getStudentAttendanceStats(s.rollNumber);
    if (stat.percentage >= 75) safeCount++;
    else if (stat.percentage >= 65) warningCount++;
    else criticalCount++;

    if (stat.percentage < 75) {
      defaulters.push({ student: s, stat });
    }
  });

  document.getElementById("analyticsSafeCount").textContent = safeCount;
  document.getElementById("analyticsWarningCount").textContent = warningCount;
  document.getElementById("analyticsCriticalCount").textContent = criticalCount;

  const tbody = document.getElementById("defaultersTableTbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  if (defaulters.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:32px; color:var(--text-muted);">No attendance defaulters. All students meet the 75% criteria! 🎉</td></tr>`;
    return;
  }

  defaulters.sort((a, b) => a.stat.percentage - b.stat.percentage);

  defaulters.forEach(({ student, stat }) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><b>#${student.rollNumber}</b></td>
      <td>
        <div class="student-table-name">${student.name}</div>
        <div class="student-table-sub">${student.className} • ${student.section || 'Sec-A'}</div>
      </td>
      <td>
        <span class="percent-chip ${stat.percentage < 65 ? 'danger' : 'warning'}">${stat.percentage}%</span>
      </td>
      <td>${stat.presentDays} of ${stat.totalDays} Days</td>
      <td><b style="color:var(--danger);">${Math.max(1, Math.ceil((0.75 * stat.totalDays - stat.presentDays) / 0.25))} more classes required</b></td>
      <td>
        <div>${student.parentContact || '—'}</div>
        <div class="student-table-sub">Guardian: ${student.fatherName || '—'}</div>
      </td>
      <td>
        <span class="badge ${stat.percentage < 65 ? 'badge-danger' : 'badge-warning'}">
          ${stat.percentage < 65 ? 'Critical Shortage' : 'Borderline'}
        </span>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function downloadShortageReport() {
  const rows = [["Roll Number", "Student Name", "Class", "Section", "Attendance %", "Classes Attended", "Classes Missed", "Parent Contact"]];

  students.forEach(s => {
    const stat = getStudentAttendanceStats(s.rollNumber);
    if (stat.percentage < 75) {
      rows.push([
        s.rollNumber,
        s.name,
        s.className,
        s.section || "Sec-A",
        `${stat.percentage}%`,
        stat.presentDays,
        stat.absentDays,
        s.parentContact || ""
      ]);
    }
  });

  exportArrayToCSV(rows, `attendance_shortage_report_${todayDateString()}.csv`);
}

function exportFullCSV() {
  const rows = [
    ["Roll Number", "Student Name", "Class", "Section", "Joining Date", "Email", "Phone", "Father Name", "Parent Contact", "Hometown", "Total Marked Days", "Present Days", "Absent Days", "Attendance %", "Eligibility"]
  ];

  students.forEach(s => {
    const stat = getStudentAttendanceStats(s.rollNumber);
    rows.push([
      s.rollNumber,
      s.name,
      s.className,
      s.section || "Sec-A",
      s.joiningDate || "",
      s.email || "",
      s.phone || "",
      s.fatherName || "",
      s.parentContact || "",
      s.village || "",
      stat.totalDays,
      stat.presentDays,
      stat.absentDays,
      `${stat.percentage}%`,
      stat.percentage >= 75 ? "Eligible" : "Shortage"
    ]);
  });

  exportArrayToCSV(rows, `full_students_attendance_${todayDateString()}.csv`);
}

function exportArrayToCSV(rows, filename) {
  const csvContent = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
  toast(`Report downloaded: ${filename}`, "success");
}

// ========================================================
// STUDENT PORTAL IMPLEMENTATIONS
// ========================================================
function renderStudentDashboard() {
  if (!currentUser || currentUser.role !== "student") return;

  const roll = currentUser.rollNumber;
  const s = students.find(item => item.rollNumber === roll) || currentUser.studentData;
  const stat = getStudentAttendanceStats(roll);

  // Update Hero Banner
  document.getElementById("studentHeroAvatar").textContent = s.name.charAt(0);
  document.getElementById("studentHeroName").textContent = s.name;
  document.getElementById("studentHeroRoll").textContent = s.rollNumber;
  document.getElementById("studentHeroClass").textContent = s.className || "B.Tech Computer Science";
  document.getElementById("studentHeroSection").textContent = s.section || "Section A";

  const statusBadge = document.getElementById("studentStatusBadge");
  const statusText = document.getElementById("studentAttendanceStatusText");

  if (stat.percentage >= 75) {
    statusBadge.className = "student-status-indicator";
    statusText.textContent = "Safe Standing (Eligible)";
    statusText.style.color = "#ffffff";
  } else {
    statusBadge.className = "student-status-indicator";
    statusBadge.style.borderColor = "var(--danger)";
    statusText.textContent = "Attendance Shortage Alert";
    statusText.style.color = "#fca5a5";
  }

  // Update Big Circular Radial Gauge
  document.getElementById("studentOverallPercentage").textContent = `${stat.percentage}%`;
  const gaugeFill = document.getElementById("studentGaugeFill");
  if (gaugeFill) {
    const circumference = 2 * Math.PI * 68; // 427.25
    const offset = circumference - (stat.percentage / 100) * circumference;
    gaugeFill.style.strokeDashoffset = offset;
    gaugeFill.style.stroke = stat.percentage >= 75 ? "var(--success)" : "var(--danger)";
  }

  // Smart Advice Box
  const adviceBox = document.getElementById("studentSmartAdvice");
  if (adviceBox) {
    adviceBox.className = `student-smart-advice ${stat.percentage >= 75 ? 'advice-safe' : 'advice-shortage'}`;
    adviceBox.innerHTML = `
      <div style="font-weight:700; margin-bottom:2px;">${stat.percentage >= 75 ? '🎉 Attendance Target Met' : '⚠️ Action Required'}</div>
      <div>${stat.advice}</div>
    `;
  }

  // Attendance Breakdown Numbers
  document.getElementById("studentTotalWorkingDays").textContent = stat.totalDays;
  document.getElementById("studentDaysPresent").textContent = stat.presentDays;
  document.getElementById("studentDaysAbsent").textContent = stat.absentDays;
  document.getElementById("studentDaysLate").textContent = stat.lateDays;

  // Student Approved Leaves count
  const myLeaves = leaves.filter(l => l.rollNumber === roll && l.status === "Approved");
  document.getElementById("studentLeavesApprovedCount").textContent = myLeaves.length;

  // Recent 10 Days Timeline
  const timelineContainer = document.getElementById("studentRecentTimeline");
  if (timelineContainer) {
    timelineContainer.innerHTML = "";
    const dates = Object.keys(attendance).sort().reverse().slice(0, 10);

    dates.forEach(d => {
      const mark = attendance[d][roll] || "unmarked";
      let badge = `<span class="badge badge-subtle">No Class / Unmarked</span>`;
      if (mark === "present") badge = `<span class="badge badge-success">✓ Present</span>`;
      else if (mark === "absent") badge = `<span class="badge badge-danger">✕ Absent</span>`;
      else if (mark === "late") badge = `<span class="badge badge-warning">⏱ Late Arrival</span>`;

      const item = document.createElement("div");
      item.className = "timeline-item";
      item.innerHTML = `
        <span class="timeline-date">${formatDateDisplay(d)}</span>
        <div>${badge}</div>
      `;
      timelineContainer.appendChild(item);
    });
  }
}

function renderStudentSubjects() {
  if (!currentUser || currentUser.role !== "student") return;
  const roll = currentUser.rollNumber;
  const stat = getStudentAttendanceStats(roll);

  const container = document.getElementById("studentSubjectsGrid");
  if (!container) return;
  container.innerHTML = "";

  // Academic subjects curriculum
  const subjects = [
    { code: "CS-301", title: "Data Structures & Algorithms", faculty: "Dr. K. Srinivas", variance: 4 },
    { code: "CS-302", title: "Database Management Systems", faculty: "Prof. Ananya Sen", variance: -2 },
    { code: "CS-303", title: "Computer Networks & Protocols", faculty: "Dr. P. Ramesh", variance: 1 },
    { code: "CS-304", title: "Operating Systems & Linux", faculty: "Prof. S. Verma", variance: -5 },
    { code: "CS-305", title: "Software Engineering & Agile", faculty: "Dr. M. Lakshmi", variance: 3 },
    { code: "CS-306", title: "Full-Stack Web Development Lab", faculty: "Prof. T. Reddy", variance: 6 }
  ];

  subjects.forEach(sub => {
    // Calculate subject specific percentage with realistic minor subject variance
    const subPct = Math.min(100, Math.max(45, stat.percentage + sub.variance));
    const classesHeld = Math.max(14, stat.totalDays + (sub.code === 'CS-306' ? -4 : 2));
    const classesAttended = Math.round((subPct / 100) * classesHeld);
    const isSafe = subPct >= 75;

    const card = document.createElement("div");
    card.className = "subject-card";
    card.innerHTML = `
      <div class="subject-header">
        <div>
          <h4>${sub.title}</h4>
          <span>${sub.code} • Faculty: ${sub.faculty}</span>
        </div>
        <span class="percent-chip ${isSafe ? 'safe' : 'danger'}">${subPct}%</span>
      </div>

      <div class="subject-progress-box">
        <div class="subject-meta-row">
          <span>Attended: <b>${classesAttended} / ${classesHeld}</b> classes</span>
          <span style="color: ${isSafe ? 'var(--success)' : 'var(--danger)'}; font-weight:700;">
            ${isSafe ? 'Eligible' : 'Shortage'}
          </span>
        </div>
        <div class="subject-bar">
          <span style="width: ${subPct}%; background: ${isSafe ? 'var(--success)' : 'var(--danger)'};"></span>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

function renderStudentCalendar() {
  if (!currentUser || currentUser.role !== "student") return;
  const roll = currentUser.rollNumber;

  const monthTitle = document.getElementById("calendarMonthTitle");
  const grid = document.getElementById("studentCalendarGrid");
  if (!grid) return;
  grid.innerHTML = "";

  const year = currentCalendarDate.getFullYear();
  const month = currentCalendarDate.getMonth();

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  if (monthTitle) {
    monthTitle.textContent = `${monthNames[month]} ${year}`;
  }

  // Day Headers (Sun - Sat)
  const daysOfWeek = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  daysOfWeek.forEach(day => {
    const h = document.createElement("div");
    h.className = "calendar-header-cell";
    h.textContent = day;
    grid.appendChild(h);
  });

  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Blank cells for days before the 1st
  for (let i = 0; i < firstDayIndex; i++) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "calendar-day-cell";
    emptyCell.style.opacity = "0.3";
    emptyCell.style.background = "transparent";
    grid.appendChild(emptyCell);
  }

  // Render month days
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dateObj = new Date(year, month, day);
    const isSunday = dateObj.getDay() === 0;
    const isSaturday = dateObj.getDay() === 6;

    const cell = document.createElement("div");
    cell.className = `calendar-day-cell ${isSunday || isSaturday ? 'weekend' : ''}`;

    let statusBadge = "";
    if (isSunday) {
      statusBadge = `<span class="calendar-day-badge" style="background:#cbd5e1; color:#334155;">Sunday</span>`;
    } else if (attendance[dateStr] && attendance[dateStr][roll]) {
      const st = attendance[dateStr][roll];
      if (st === "present") statusBadge = `<span class="calendar-day-badge cal-badge-present">Present</span>`;
      else if (st === "absent") statusBadge = `<span class="calendar-day-badge cal-badge-absent">Absent</span>`;
      else if (st === "late") statusBadge = `<span class="calendar-day-badge cal-badge-late">Late</span>`;
    }

    cell.innerHTML = `
      <div class="calendar-day-num">${day}</div>
      ${statusBadge}
    `;
    grid.appendChild(cell);
  }
}

function changeCalendarMonth(delta) {
  currentCalendarDate.setMonth(currentCalendarDate.getMonth() + delta);
  renderStudentCalendar();
}

function renderStudentLeaves() {
  if (!currentUser || currentUser.role !== "student") return;
  const roll = currentUser.rollNumber;

  const container = document.getElementById("studentMyLeavesList");
  if (!container) return;
  container.innerHTML = "";

  const myLeaves = leaves.filter(l => l.rollNumber === roll);

  if (myLeaves.length === 0) {
    container.innerHTML = `<p class="text-muted text-sm" style="padding: 16px;">You haven't submitted any leave applications yet.</p>`;
    return;
  }

  myLeaves.forEach(l => {
    let badge = `<span class="badge badge-warning">Pending Review</span>`;
    if (l.status === "Approved") badge = `<span class="badge badge-success">✓ Approved</span>`;
    else if (l.status === "Rejected") badge = `<span class="badge badge-danger">✕ Rejected</span>`;

    const card = document.createElement("div");
    card.className = "leave-request-card";
    card.innerHTML = `
      <div class="leave-request-head">
        <span class="badge badge-subtle">${l.leaveType}</span>
        ${badge}
      </div>
      <p style="font-size:13px; font-weight:700; margin-bottom:4px;">${formatDateDisplay(l.fromDate)} → ${formatDateDisplay(l.toDate)}</p>
      <p style="font-size:12px; color:var(--text-muted);">${l.reason}</p>
    `;
    container.appendChild(card);
  });
}

function handleApplyLeave(event) {
  event.preventDefault();
  if (!currentUser || currentUser.role !== "student") return;

  const fromDate = document.getElementById("leaveFromDate").value;
  const toDate = document.getElementById("leaveToDate").value;
  const type = document.getElementById("leaveTypeSelect").value;
  const reason = document.getElementById("leaveReasonInput").value.trim();

  if (new Date(fromDate) > new Date(toDate)) {
    toast("From date cannot be later than To date!", "danger");
    return;
  }

  const newLeave = {
    id: `LR-${Math.floor(100 + Math.random() * 900)}`,
    rollNumber: currentUser.rollNumber,
    studentName: currentUser.displayName,
    leaveType: type,
    fromDate: fromDate,
    toDate: toDate,
    reason: reason,
    status: "Pending",
    appliedOn: todayDateString()
  };

  leaves.unshift(newLeave);
  saveToStorage();
  updatePendingLeavesBadge();
  document.getElementById("applyLeaveForm").reset();
  renderStudentLeaves();
  toast("Leave application submitted successfully for faculty review!", "success");
}

function renderStudentProfile() {
  if (!currentUser || currentUser.role !== "student") return;
  const roll = currentUser.rollNumber;
  const s = students.find(item => item.rollNumber === roll) || currentUser.studentData;
  const stat = getStudentAttendanceStats(roll);

  const container = document.getElementById("studentFullProfileView");
  if (!container) return;

  container.innerHTML = `
    <div>
      <div class="profile-section-title">Official Student Records</div>
      <div class="profile-fields-list">
        <div class="profile-field-item"><label>Student Name</label><span>${s.name}</span></div>
        <div class="profile-field-item"><label>Roll Number</label><span>${s.rollNumber}</span></div>
        <div class="profile-field-item"><label>Program / Class</label><span>${s.className}</span></div>
        <div class="profile-field-item"><label>Section</label><span>${s.section || 'Sec-A'}</span></div>
        <div class="profile-field-item"><label>Official Email</label><span>${s.email}</span></div>
        <div class="profile-field-item"><label>Contact Number</label><span>${s.phone}</span></div>
        <div class="profile-field-item"><label>Admission Date</label><span>${s.joiningDate}</span></div>
        <div class="profile-field-item"><label>Date of Birth</label><span>${s.dob || '—'}</span></div>
        <div class="profile-field-item"><label>Blood Group</label><span>${s.bloodGroup || 'O+'}</span></div>
        <div class="profile-field-item"><label>Father / Guardian</label><span>${s.fatherName || '—'}</span></div>
        <div class="profile-field-item"><label>Parent Contact</label><span>${s.parentContact || '—'}</span></div>
        <div class="profile-field-item"><label>Hometown / Village</label><span>${s.village}</span></div>
      </div>
    </div>

    <div style="background:var(--bg-subtle); padding:20px; border-radius:12px; border:1px solid var(--border-light); text-align:center;">
      <div class="student-avatar-big" style="margin: 0 auto 12px; background:var(--primary); color:white;">${s.name.charAt(0)}</div>
      <h3 style="font-size:16px;">${s.name}</h3>
      <p style="font-size:12px; color:var(--text-muted); margin-bottom:16px;">Verified Student Badge</p>

      <div style="padding:14px; background:white; border-radius:10px; margin-bottom:14px; border:1px solid var(--border-light);">
        <span style="font-size:11px; text-transform:uppercase; color:var(--text-muted);">Overall Attendance</span>
        <h2 style="font-size:32px; color:${stat.percentage >= 75 ? 'var(--success)' : 'var(--danger)'};">${stat.percentage}%</h2>
        <span class="badge ${stat.percentage >= 75 ? 'badge-success' : 'badge-danger'}">
          ${stat.percentage >= 75 ? 'Exam Eligible' : 'Shortage Notice'}
        </span>
      </div>

      <p style="font-size:11px; color:var(--text-muted);">
        Signed by Office of Academic Affairs<br>
        Campus Security & Examination Division
      </p>
    </div>
  `;
}

// ========================================================
// ASR DISTRICT & ITDA DIRECTORY (2026) ENGINE
// ========================================================
function renderAsrDirectory() {
  const container = document.getElementById("asrOfficersDirectoryGrid");
  if (!container) return;
  container.innerHTML = "";

  const query = document.getElementById("dirSearchInput")?.value.trim().toLowerCase() || "";
  const deptFilter = document.getElementById("dirDeptSelect")?.value || "ALL";

  const totalAllBadge = document.getElementById("dirCountAll");
  if (totalAllBadge) totalAllBadge.textContent = asrOfficers.length;

  const filtered = asrOfficers.filter(officer => {
    // Level filter
    if (selectedDirectoryLevel !== "ALL" && officer.level !== selectedDirectoryLevel) {
      return false;
    }
    // Department filter
    if (deptFilter !== "ALL" && officer.department !== deptFilter) {
      return false;
    }
    // Search query
    if (query) {
      const matchName = officer.name.toLowerCase().includes(query);
      const matchDesig = officer.designation.toLowerCase().includes(query);
      const matchDept = officer.department.toLowerCase().includes(query);
      const matchJurisdiction = (officer.jurisdiction || "").toLowerCase().includes(query);
      const matchWork = (officer.workIn2026 || "").toLowerCase().includes(query);
      const matchPhone = (officer.phone || "").toLowerCase().includes(query) || (officer.mobile || "").toLowerCase().includes(query);
      if (!matchName && !matchDesig && !matchDept && !matchJurisdiction && !matchWork && !matchPhone) {
        return false;
      }
    }
    return true;
  });

  const visibleCountBadge = document.getElementById("dirVisibleCount");
  if (visibleCountBadge) visibleCountBadge.textContent = filtered.length;

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 48px; background: white; border-radius: 16px; border: 1px solid var(--border-light);">
        <p style="font-size: 16px; font-weight: 700; color: var(--text-main); margin-bottom: 6px;">No officers match your filter</p>
        <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 16px;">Try clearing search keywords or selecting "All Levels".</p>
        <button type="button" class="btn btn-sm btn-outline" onclick="resetDirectoryFilters()">Reset Filters</button>
      </div>
    `;
    return;
  }

  filtered.forEach(officer => {
    const card = document.createElement("div");
    card.className = "officer-card";

    let badgeClass = "badge-level-" + (officer.level.includes("Village") ? "Village" : officer.level);

    card.innerHTML = `
      <div class="officer-card-head">
        <div class="officer-name-box">
          <h3>${officer.name}</h3>
          <span class="officer-desig">${officer.designation}</span>
          <span class="officer-dept">${officer.department}</span>
        </div>
        <span class="officer-level-badge ${badgeClass}">${officer.level}</span>
      </div>

      <div class="officer-detail-row">
        <div class="detail-line">
          <strong>Jurisdiction:</strong>
          <span>${officer.jurisdiction}</span>
        </div>
        <div class="detail-line">
          <strong>Office:</strong>
          <span>${officer.officeLocation}</span>
        </div>
      </div>

      <div class="officer-contact-bar">
        <a href="tel:${officer.mobile.replace(/[^0-9+]/g, '')}" class="btn-contact btn-call" title="Call Official Contact">
          <span>📞 ${officer.mobile.split(' ')[0] + ' ' + (officer.mobile.split(' ')[1] || '')}</span>
        </a>
        <a href="mailto:${officer.email}" class="btn-contact btn-email" title="Send Official Email">
          <span>✉️ ${officer.email}</span>
        </a>
      </div>

      <div class="officer-work-box">
        <strong>Mandate & Key Responsibilities in 2026:</strong>
        <p>${officer.workIn2026}</p>
      </div>
    `;

    container.appendChild(card);
  });
}

function filterDirectoryLevel(level, element) {
  selectedDirectoryLevel = level;
  document.querySelectorAll(".directory-level-tabs .dir-tab").forEach(tab => tab.classList.remove("active"));
  if (element) element.classList.add("active");
  renderAsrDirectory();
}

function resetDirectoryFilters() {
  selectedDirectoryLevel = "ALL";
  const searchInput = document.getElementById("dirSearchInput");
  if (searchInput) searchInput.value = "";
  const deptSelect = document.getElementById("dirDeptSelect");
  if (deptSelect) deptSelect.value = "ALL";

  document.querySelectorAll(".directory-level-tabs .dir-tab").forEach((tab, idx) => {
    if (idx === 0) tab.classList.add("active");
    else tab.classList.remove("active");
  });

  renderAsrDirectory();
}

function exportAsrDirectoryCSV() {
  const rows = [
    ["Officer ID", "Officer Name", "Designation", "Administrative Level", "Department", "Jurisdiction", "Office Location", "Office Phone", "Mobile / CUG", "Official Email", "Work & Responsibilities in 2026"]
  ];

  asrOfficers.forEach(o => {
    rows.push([
      o.id,
      o.name,
      o.designation,
      o.level,
      o.department,
      o.jurisdiction,
      o.officeLocation,
      o.phone || "",
      o.mobile || "",
      o.email || "",
      o.workIn2026 || ""
    ]);
  });

  exportArrayToCSV(rows, `ASR_District_ITDA_Officers_Directory_2026.csv`);
}

function getFallbackAsrOfficers() {
  return [
    {
      "id": "OFF-001",
      "name": "Smt. T. Nishanthi, IAS",
      "designation": "District Collector & District Magistrate",
      "level": "District",
      "department": "District Administration & Revenue",
      "jurisdiction": "Alluri Sitharama Raju (ASR) District",
      "officeLocation": "District Collectorate, Paderu - 531024",
      "phone": "08935-293448",
      "mobile": "+91 94910 61201",
      "email": "collector-alluri@ap.gov.in",
      "workIn2026": "Head of District Administration, overall coordination of 11 ITDA agency mandals, disaster relief, law and order, and public grievance redressal."
    },
    {
      "id": "OFF-002",
      "name": "Sri Aditya Verma, IAS",
      "designation": "Project Officer (PO), ITDA Paderu",
      "level": "ITDA",
      "department": "Tribal Welfare & Education",
      "jurisdiction": "Paderu ITDA (11 Scheduled Agency Mandals)",
      "officeLocation": "ITDA Administrative Complex, Paderu",
      "phone": "08935-250222",
      "mobile": "+91 94909 57002",
      "email": "poitda-paderu@ap.gov.in",
      "workIn2026": "Single-line administrative head for tribal development, execution of tribal sub-plan, supervision of Ashram schools, Post-Matric hostels, and student welfare portals."
    },
    {
      "id": "OFF-003",
      "name": "Smt. Pooja Tirumani, IAS",
      "designation": "Joint Collector & Additional District Magistrate",
      "level": "District",
      "department": "Civil Supplies & Development",
      "jurisdiction": "ASR District",
      "officeLocation": "Collectorate, Paderu",
      "phone": "08935-293450",
      "mobile": "+91 90147 90402",
      "email": "jc-alluri@ap.gov.in",
      "workIn2026": "Public Distribution System (PDS) in remote agency villages, welfare scheme disbursements, land administration, and rural development programs."
    },
    {
      "id": "OFF-004",
      "name": "Sri Amit Bardar, IPS",
      "designation": "Superintendent of Police (SP)",
      "level": "District",
      "department": "Police & Law Enforcement",
      "jurisdiction": "ASR District Police Division",
      "officeLocation": "District Police Office, Paderu",
      "phone": "08931-250233",
      "mobile": "+91 94407 96002",
      "email": "sp-alluri@ap.gov.in",
      "workIn2026": "District law enforcement, anti-narcotics drives, agency border security, student protection, and community policing in interior tribal hamlets."
    },
    {
      "id": "OFF-005",
      "name": "Sri Ch. Venkateswara Rao",
      "designation": "Assistant Project Officer (APO - Education)",
      "level": "ITDA",
      "department": "Tribal Welfare & Education",
      "jurisdiction": "Paderu ITDA Educational Institutions",
      "officeLocation": "ITDA Complex, Paderu",
      "phone": "08935-250240",
      "mobile": "+91 94909 57210",
      "email": "apo-edu-paderu@ap.gov.in",
      "workIn2026": "Monitoring 240+ Ashram High Schools, Post-Matric Hostels, attendance portal compliance, teacher deployment, and ensuring 75% attendance for scholarship eligibility."
    },
    {
      "id": "OFF-006",
      "name": "Sri L. Ranga Rao",
      "designation": "District Tribal Welfare Officer (DTWO)",
      "level": "District",
      "department": "Tribal Welfare",
      "jurisdiction": "ASR District",
      "officeLocation": "Tribal Welfare Complex, Paderu",
      "phone": "08935-250215",
      "mobile": "+91 94909 57205",
      "email": "dtwo-alluri@ap.gov.in",
      "workIn2026": "Implementation of Post-Matric scholarships, Ambedkar Overseas scholarships, hostel admissions, tribal youth skill development, and community hall sanctions."
    },
    {
      "id": "OFF-007",
      "name": "Smt. P. Renuka",
      "designation": "District Educational Officer (DEO)",
      "level": "District",
      "department": "School Education",
      "jurisdiction": "ASR District",
      "officeLocation": "DEO Office, Paderu",
      "phone": "08935-250280",
      "mobile": "+91 94909 57220",
      "email": "deo-alluri@ap.gov.in",
      "workIn2026": "Academic supervision of primary and secondary government schools, mid-day meals quality check, teacher training, and SSC board examinations."
    },
    {
      "id": "OFF-008",
      "name": "Dr. C. Jamal Basha",
      "designation": "District Medical & Health Officer (DM&HO)",
      "level": "District",
      "department": "Health & Family Welfare",
      "jurisdiction": "ASR District",
      "officeLocation": "Medical & Health Office, Paderu",
      "phone": "08935-250310",
      "mobile": "+91 94909 57230",
      "email": "dmho-alluri@ap.gov.in",
      "workIn2026": "Supervision of 48 agency PHCs/CHCs, mobile medical units (MMUs), malaria control, student health checkups in residential hostels, and maternal health."
    },
    {
      "id": "OFF-009",
      "name": "Sri P. Ambedkar",
      "designation": "District Revenue Officer (DRO)",
      "level": "District",
      "department": "Revenue & Magisterial",
      "jurisdiction": "ASR District",
      "officeLocation": "Collectorate, Paderu",
      "phone": "08935-293452",
      "mobile": "+91 94910 61203",
      "email": "dro-alluri@ap.gov.in",
      "workIn2026": "District revenue appeals, land acquisition, certificate issuances (Caste, Income, Residence), election coordination, and protocol management."
    },
    {
      "id": "OFF-010",
      "name": "Sri K. Appala Naidu",
      "designation": "Revenue Divisional Officer (RDO), Paderu",
      "level": "Division",
      "department": "Revenue Sub-Division",
      "jurisdiction": "Paderu Revenue Division (11 Mandals)",
      "officeLocation": "Sub-Collector Office, Paderu",
      "phone": "08935-250110",
      "mobile": "+91 94910 61210",
      "email": "rdo-paderu@ap.gov.in",
      "workIn2026": "Sub-divisional magistrate, revenue court disputes, inspection of mandal tahsildars, disaster management, and public distribution verification."
    },
    {
      "id": "OFF-011",
      "name": "Sri M. V. Satyanarayana",
      "designation": "Executive Engineer (EE), Tribal Welfare Engineering",
      "level": "District",
      "department": "Engineering & Infrastructure",
      "jurisdiction": "Paderu ITDA Engineering Division",
      "officeLocation": "Engineering Office, ITDA, Paderu",
      "phone": "08935-250350",
      "mobile": "+91 94909 57215",
      "email": "ee-twed-paderu@ap.gov.in",
      "workIn2026": "Civil construction of modern Ashram high school complexes, tribal girls' hostels, drinking water networks, and school sports infrastructure."
    },
    {
      "id": "OFF-012",
      "name": "Sri S. Ramana Murthy",
      "designation": "District Panchayat Officer (DPO)",
      "level": "District",
      "department": "Panchayat Raj & Rural Governance",
      "jurisdiction": "ASR District (245+ Gram Panchayats)",
      "officeLocation": "DPO Office, Paderu",
      "phone": "08935-250410",
      "mobile": "+91 94910 61250",
      "email": "dpo-alluri@ap.gov.in",
      "workIn2026": "Gram Panchayat administration, sanitation drives in tribal villages, solid waste management, and monitoring of Village Secretariats (Grama Sachivalayams)."
    },
    {
      "id": "OFF-013",
      "name": "Sri B. Kameswara Rao",
      "designation": "Tahsildar & Executive Magistrate, Paderu",
      "level": "Mandalam",
      "department": "Revenue",
      "jurisdiction": "Paderu Mandal (Headquarters)",
      "officeLocation": "Tahsildar Office, Paderu",
      "phone": "08935-250125",
      "mobile": "+91 94910 61280",
      "email": "tahsildar-paderu@ap.gov.in",
      "workIn2026": "Mandal land records, issuance of Integrated Caste & Income certificates for student scholarships, law and order, and local grievance redressal."
    },
    {
      "id": "OFF-014",
      "name": "Smt. M. Saraswathi",
      "designation": "Mandal Parishad Development Officer (MPDO), Paderu",
      "level": "Mandalam",
      "department": "Panchayat Raj & Rural Governance",
      "jurisdiction": "Paderu Mandal",
      "officeLocation": "MPDO Office, Paderu",
      "phone": "08935-250130",
      "mobile": "+91 94910 61300",
      "email": "mpdo-paderu@ap.gov.in",
      "workIn2026": "MGNREGS rural employment, rural road repair, oversight of Grama Sachivalayams, drinking water schemes, and tribal housing development."
    },
    {
      "id": "OFF-015",
      "name": "Sri V. Govinda Rao",
      "designation": "Tahsildar, Araku Valley",
      "level": "Mandalam",
      "department": "Revenue",
      "jurisdiction": "Araku Valley Mandal",
      "officeLocation": "Tahsildar Office, Araku Valley",
      "phone": "08936-249222",
      "mobile": "+91 94910 61281",
      "email": "tahsildar-araku@ap.gov.in",
      "workIn2026": "Tourism zone land verification, tribal land protection, farmer certifications, and grievance handling for local tribal farmers."
    },
    {
      "id": "OFF-016",
      "name": "Village Welfare & Education Assistant (W&ED)",
      "designation": "Welfare & Education Secretary",
      "level": "Grama Panchayat / Village",
      "department": "Grama Sachivalayam System",
      "jurisdiction": "Gram Panchayats across 11 Agency Mandals",
      "officeLocation": "Grama Sachivalayam (Village Secretariats)",
      "phone": "1902 (Toll Free) / CUG",
      "mobile": "+91 94910 61500 (Representative)",
      "email": "welfare-village@ap.gov.in",
      "workIn2026": "The village-level frontline officer for students: monitors daily school and college attendance, reports student dropouts, verifies scholarship eligibility, and coordinates with tribal parents."
    },
    {
      "id": "OFF-017",
      "name": "Panchayat Secretary (Grade V / VI)",
      "designation": "Panchayat Secretary",
      "level": "Grama Panchayat / Village",
      "department": "Panchayat Raj & Rural Governance",
      "jurisdiction": "Village Gram Panchayats (Paderu, Araku, etc.)",
      "officeLocation": "Grama Panchayat Offices",
      "phone": "08935-250100",
      "mobile": "+91 94910 61510 (Representative)",
      "email": "panchayat-sec@ap.gov.in",
      "workIn2026": "Executive head of Gram Panchayat: street lighting, village sanitation, drinking water chlorination, birth/death registration, and Grama Sabha records."
    },
    {
      "id": "OFF-018",
      "name": "Village Revenue Officer (VRO - Grade II)",
      "designation": "Village Revenue Officer",
      "level": "Grama Panchayat / Village",
      "department": "District Administration & Revenue",
      "jurisdiction": "Revenue Villages across ASR Agency",
      "officeLocation": "Village Secretariat",
      "phone": "08935-250101",
      "mobile": "+91 94910 61520 (Representative)",
      "email": "vro-alluri@ap.gov.in",
      "workIn2026": "Field inspection of student residential proof, income verification, land records update, natural disaster crop loss reporting, and patta passbooks."
    }
  ];
}

// ========================================================
// WINDOW LOAD ENTRY POINT
// ========================================================
window.addEventListener("DOMContentLoaded", () => {
  initApp();
});
