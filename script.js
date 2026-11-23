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
let asrSachivalayams = [];
let currentDirectoryView = "officers";
let selectedDirectoryLevel = "ALL";
let selectedDirectoryMandal = "ALL";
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

    if (s) {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed) && parsed.length >= 46) {
        students = parsed;
      }
    }
    if (a) attendance = JSON.parse(a);
    if (l) leaves = JSON.parse(l);
    if (sess) currentUser = JSON.parse(sess);
  } catch (e) {
    console.error("Storage load error:", e);
  }
  // Guarantee all 46 students are loaded
  if (!students || students.length < 46) {
    students = getFallbackStudents();
    saveToStorage();
  }
}

// ========================================================
// INITIALIZATION & DATA SEEDING
// ========================================================
async function initApp() {
  loadFromStorage();

  // Ensure students are loaded
  if (!students || students.length === 0) {
    try {
      const res = await fetch("students.json");
      if (res.ok) {
        students = await res.json();
      }
    } catch (e) {
      console.warn("Could not load students.json via fetch, using fallback:", e);
    }
    if (!students || students.length === 0) {
      students = getFallbackStudents();
    }
  }

  // If attendance is empty or has zero students, seed historical attendance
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

  // Load ASR Grama Sachivalayams & Mapped Villages
  try {
    const resSachi = await fetch("asr_sachivalayam_villages.json");
    if (resSachi.ok) {
      asrSachivalayams = await resSachi.json();
    }
  } catch (e) {
    console.warn("Could not load asr_sachivalayam_villages.json via fetch:", e);
  }
  if (!asrSachivalayams || asrSachivalayams.length === 0) {
    asrSachivalayams = getFallbackAsrSachivalayams();
  }

  saveToStorage();
  populateQuickStudentDropdown();

  // Pre-render directory so directory cards exist immediately
  renderAsrDirectory();

  // Launch directly into active portal with all features ready!
  if (!currentUser) {
    currentUser = {
      role: "teacher",
      username: "teacher",
      displayName: "Prof. R. V. Sharma",
      designation: "APO (Education) • ITDA Paderu"
    };
    saveToStorage();
  }

  document.getElementById("loginPage")?.classList.add("hidden");
  document.getElementById("appContainer")?.classList.remove("hidden");
  setupUserShell();
  populateTopbarStudentDropdown();

  if (currentUser.role === "teacher") {
    navigateTo("teacher-dashboard");
  } else {
    navigateTo("student-dashboard");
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
  const today = todayDateString();
  const seedDates = [
    "2026-10-05", "2026-10-06", "2026-10-07", "2026-10-08", "2026-10-09",
    "2026-10-12", "2026-10-13", "2026-10-14", "2026-10-15", "2026-10-16",
    "2026-10-19", "2026-10-20", "2026-10-21", "2026-10-22", "2026-10-23",
    "2026-10-26", "2026-10-27", "2026-10-28",
    today
  ];

  seedDates.forEach((date, dateIdx) => {
    attendance[date] = {};
    students.forEach((s) => {
      const rollNum = Number(s.rollNumber) || 1;
      const hash = (rollNum * 17 + dateIdx * 31) % 100;

      // Realistic attendance distribution for academic tracking
      if (rollNum === 7 || rollNum === 19 || rollNum === 33 || rollNum === 42) {
        attendance[date][s.rollNumber] = hash < 45 ? "present" : (hash < 60 ? "late" : "absent");
      } else if (rollNum === 10 || rollNum === 24 || rollNum === 38) {
        attendance[date][s.rollNumber] = hash < 72 ? "present" : (hash < 82 ? "late" : "absent");
      } else {
        attendance[date][s.rollNumber] = hash < 88 ? "present" : (hash < 94 ? "late" : "absent");
      }
    });
  });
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
  const tabAdmin = document.getElementById("tabAdmin");
  const teacherForm = document.getElementById("teacherLoginForm");
  const studentForm = document.getElementById("studentLoginForm");
  const errorMsg = document.getElementById("loginError");

  if (errorMsg) errorMsg.textContent = "";

  tabTeacher?.classList.remove("active");
  tabStudent?.classList.remove("active");
  tabAdmin?.classList.remove("active");

  if (role === "teacher") {
    tabTeacher?.classList.add("active");
    teacherForm?.classList.remove("hidden");
    studentForm?.classList.add("hidden");
    const uInput = document.getElementById("teacherUser");
    const pInput = document.getElementById("teacherPass");
    if (uInput) uInput.value = "teacher";
    if (pInput) pInput.value = "teach123";
  } else if (role === "admin") {
    tabAdmin?.classList.add("active");
    teacherForm?.classList.remove("hidden");
    studentForm?.classList.add("hidden");
    const uInput = document.getElementById("teacherUser");
    const pInput = document.getElementById("teacherPass");
    if (uInput) uInput.value = "admin";
    if (pInput) pInput.value = "admin123";
  } else {
    tabStudent?.classList.add("active");
    teacherForm?.classList.add("hidden");
    studentForm?.classList.remove("hidden");
  }
}

function handleTeacherLogin(event) {
  event.preventDefault();
  const username = document.getElementById("teacherUser").value.trim();
  const password = document.getElementById("teacherPass").value;
  const errorMsg = document.getElementById("loginError");

  const match = FACULTY_CREDS.find(c => c.username.toLowerCase() === username.toLowerCase() && c.password === password);

  if (!match) {
    if (errorMsg) errorMsg.textContent = "Invalid credentials. Demo: teacher / teach123 or admin / admin123";
    return;
  }

  currentUser = {
    role: match.username === "admin" ? "admin" : "teacher",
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

  const modeFac = document.getElementById("modeFaculty");
  const modeStud = document.getElementById("modeStudent");
  const modeAdm = document.getElementById("modeAdmin");
  const topbarRollWrap = document.getElementById("topbarRollWrap");
  const topbarStudentSelect = document.getElementById("topbarStudentSelect");
  const sidebarRbacLabel = document.getElementById("sidebarRbacRoleLabel");
  const topbarRbacBadge = document.getElementById("topbarRbacBadge");

  if (currentUser.role === "teacher" || currentUser.role === "admin") {
    if (currentUser.role === "admin") {
      modeFac?.classList.remove("active");
      modeStud?.classList.remove("active");
      modeAdm?.classList.add("active");
      sidebarRolePill.textContent = "ITDA Admin";
      sidebarAvatar.textContent = "A";
      sidebarAvatar.style.background = "#6d28d9";
      topbarRoleBadge.textContent = "District Admin";
      if (sidebarRbacLabel) sidebarRbacLabel.textContent = "RBAC: Admin";
      if (topbarRbacBadge) topbarRbacBadge.textContent = "Role: Admin";
    } else {
      modeFac?.classList.add("active");
      modeStud?.classList.remove("active");
      modeAdm?.classList.remove("active");
      sidebarRolePill.textContent = "Faculty";
      sidebarAvatar.textContent = "F";
      sidebarAvatar.style.background = "var(--primary)";
      topbarRoleBadge.textContent = "Faculty Admin";
      if (sidebarRbacLabel) sidebarRbacLabel.textContent = "RBAC: Faculty";
      if (topbarRbacBadge) topbarRbacBadge.textContent = "Role: Faculty";
    }
    if (topbarRollWrap) topbarRollWrap.style.display = "none";
    if (topbarStudentSelect) topbarStudentSelect.style.display = "none";
    teacherNav.classList.remove("hidden");
    studentNav.classList.add("hidden");
    sidebarUserName.textContent = currentUser.displayName;
    sidebarUserSub.textContent = currentUser.designation || "ITDA Paderu • ASR District";
    if (teacherTopbarActions) teacherTopbarActions.classList.remove("hidden");
    updatePendingLeavesBadge();
  } else {
    modeFac?.classList.remove("active");
    modeStud?.classList.add("active");
    modeAdm?.classList.remove("active");
    if (topbarRollWrap) topbarRollWrap.style.display = "inline-flex";
    if (topbarStudentSelect) {
      topbarStudentSelect.style.display = "inline-block";
      topbarStudentSelect.value = currentUser.rollNumber;
    }
    if (sidebarRbacLabel) sidebarRbacLabel.textContent = "RBAC: Roll #" + currentUser.rollNumber;
    if (topbarRbacBadge) topbarRbacBadge.textContent = "Roll #" + currentUser.rollNumber;
    teacherNav.classList.add("hidden");
    studentNav.classList.remove("hidden");
    sidebarRolePill.textContent = "Student #" + currentUser.rollNumber;
    sidebarAvatar.textContent = (currentUser.displayName || "S").charAt(0).toUpperCase();
    sidebarAvatar.style.background = "var(--accent-purple)";
    sidebarUserName.textContent = currentUser.displayName;
    sidebarUserSub.textContent = "Roll No: " + currentUser.rollNumber + " • ITDA Paderu";
    topbarRoleBadge.textContent = "Student #" + currentUser.rollNumber;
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

  // RBAC ROUTE GUARD: Protect Faculty/Teacher pages from unauthorized Student access
  const teacherRestrictedPages = [
    "teacher-dashboard",
    "teacher-register",
    "teacher-leaves",
    "teacher-analytics"
  ];

  if (currentUser && currentUser.role === "student" && teacherRestrictedPages.includes(pageId)) {
    showRbacDenied(
      "Access " + pageId.replace("teacher-", "Faculty ").toUpperCase(),
      "Faculty / Administration"
    );
    return;
  }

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

  // Populate Enrolled Students Quick Table on Dashboard (All 46 Students)
  const dashTableBody = document.getElementById("dashboardStudentsTableBody");
  if (dashTableBody) {
    dashTableBody.innerHTML = "";
    students.forEach(s => {
      const stat = getStudentAttendanceStats(s.rollNumber);
      const stToday = todayRecord[s.rollNumber] || "unmarked";
      
      let chipClass = "safe";
      if (stat.percentage < 65) chipClass = "danger";
      else if (stat.percentage < 75) chipClass = "warning";

      let statusBadge = '<span class="badge badge-subtle">Unmarked</span>';
      if (stToday === "present") statusBadge = '<span class="badge badge-success">✓ Present</span>';
      else if (stToday === "absent") statusBadge = '<span class="badge badge-danger">✗ Absent</span>';
      else if (stToday === "late") statusBadge = '<span class="badge badge-warning">⏱ Late</span>';

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><span class="user-avatar" style="width:28px; height:28px; font-size:11px;">#${s.rollNumber}</span></td>
        <td><strong style="color:var(--text-main);">${s.name}</strong></td>
        <td><span style="font-size:12px; color:var(--text-body);">${s.fatherName ? 'Father: ' + s.fatherName + ' • ' : ''}${s.village || 'Paderu Agency'}</span></td>
        <td><span class="badge badge-subtle">${s.className || 'B.Tech CS'} (${s.section || 'Sec-A'})</span></td>
        <td><span class="percent-chip ${chipClass}">${stat.percentage}%</span></td>
        <td>${statusBadge}</td>
        <td style="text-align:center;">
          <button type="button" class="btn btn-sm btn-outline" onclick="openDossierModal('${s.rollNumber}')" title="View Student Attendance Dossier">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            <span>Dossier</span>
          </button>
        </td>
      `;
      dashTableBody.appendChild(tr);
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
  // RBAC GUARD: Only Faculty and Admin can mark attendance
  if (!hasPermission("mark_attendance")) {
    showRbacDenied("Mark Student Attendance", "Faculty / Administration");
    return;
  }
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
          <button class="btn btn-sm btn-outline" title="Full Dossier" onclick="openDossierModal('${s.rollNumber}')">👁 Dossier</button>
          ${(currentUser && (currentUser.role === 'teacher' || currentUser.role === 'admin')) ? `
            <button class="btn btn-sm btn-outline" title="Edit Student Details" onclick="openEditModal('${s.rollNumber}')">✏️</button>
            <button class="btn btn-sm btn-ghost-danger" title="Remove Student" onclick="deleteStudent('${s.rollNumber}')">🗑</button>
          ` : ''}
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
  // RBAC GUARD: Only Faculty and Admin can enroll new students
  if (!hasPermission("add_student")) {
    showRbacDenied("Enroll New Student", "Faculty / Administration");
    return;
  }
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
  // RBAC GUARD: Only Faculty and Admin can edit student records
  if (!hasPermission("edit_student")) {
    showRbacDenied("Edit Student Record", "Faculty / Administration");
    return;
  }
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
  // RBAC GUARD: Only Faculty and Admin can delete student records
  if (!hasPermission("delete_student")) {
    showRbacDenied("Delete Student Record", "Faculty / Administration");
    return;
  }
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
  // RBAC GUARD: Only Faculty and Admin can approve or reject leaves
  if (!hasPermission("approve_leave")) {
    showRbacDenied("Approve / Reject Student Leaves", "Faculty / Administration");
    return;
  }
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

  // Populate Enrolled Classmates Attendance Roster (All 46 Students)
  populateStudentClassmatesTable();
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

function switchDirectoryView(viewMode) {
  currentDirectoryView = viewMode;
  const btnOfficers = document.getElementById("btnViewOfficers");
  const btnSachi = document.getElementById("btnViewSachivalayam");
  const officersGrid = document.getElementById("asrOfficersDirectoryGrid");
  const sachiGrid = document.getElementById("asrSachivalayamDirectoryGrid");
  const levelTabsWrap = document.getElementById("dirLevelTabsWrap");

  if (viewMode === "officers") {
    btnOfficers?.classList.add("active");
    btnSachi?.classList.remove("active");
    officersGrid?.classList.remove("hidden");
    sachiGrid?.classList.add("hidden");
    if (levelTabsWrap) levelTabsWrap.style.display = "flex";
  } else {
    btnOfficers?.classList.remove("active");
    btnSachi?.classList.add("active");
    officersGrid?.classList.add("hidden");
    sachiGrid?.classList.remove("hidden");
    if (levelTabsWrap) levelTabsWrap.style.display = "none";
  }
  renderAsrDirectory();
}

function renderAsrDirectory() {
  const officersContainer = document.getElementById("asrOfficersDirectoryGrid");
  const sachiContainer = document.getElementById("asrSachivalayamDirectoryGrid");

  const query = document.getElementById("dirSearchInput")?.value.trim().toLowerCase() || "";
  const mandalFilter = document.getElementById("dirMandalSelect")?.value || "ALL";
  const deptFilter = document.getElementById("dirDeptSelect")?.value || "ALL";

  // Update total counts
  const totalOfficersBadge = document.getElementById("dirTotalOfficersCount");
  if (totalOfficersBadge) totalOfficersBadge.textContent = asrOfficers.length;

  const totalSachiBadge = document.getElementById("dirTotalSachiCount");
  if (totalSachiBadge) totalSachiBadge.textContent = asrSachivalayams.length;

  const totalVillagesCount = asrSachivalayams.reduce((acc, s) => acc + (s.mappedVillages ? s.mappedVillages.length : 0), 0);
  const totalVillagesBadge = document.getElementById("dirTotalVillagesCount");
  if (totalVillagesBadge) totalVillagesBadge.textContent = totalVillagesCount;

  const totalAllBadge = document.getElementById("dirCountAll");
  if (totalAllBadge) totalAllBadge.textContent = asrOfficers.length;

  // 1. FILTER OFFICERS
  const filteredOfficers = asrOfficers.filter(officer => {
    // Level filter
    if (selectedDirectoryLevel !== "ALL" && officer.level !== selectedDirectoryLevel) {
      return false;
    }
    // Mandal filter
    if (mandalFilter !== "ALL" && officer.mandal !== mandalFilter) {
      return false;
    }
    // Department filter
    if (deptFilter !== "ALL") {
      const offDept = (officer.department || "").toLowerCase();
      const df = deptFilter.toLowerCase();
      if (df.includes("tribal") || df.includes("education")) {
        if (!offDept.includes("tribal") && !offDept.includes("education") && !offDept.includes("welfare")) return false;
      } else if (df.includes("revenue") || df.includes("district admin")) {
        if (!offDept.includes("revenue") && !offDept.includes("district admin") && !offDept.includes("civil supplies")) return false;
      } else if (df.includes("police")) {
        if (!offDept.includes("police") && !offDept.includes("law")) return false;
      } else if (df.includes("health") || df.includes("medical")) {
        if (!offDept.includes("health") && !offDept.includes("medical")) return false;
      } else if (df.includes("panchayat")) {
        if (!offDept.includes("panchayat") && !offDept.includes("rural")) return false;
      } else if (df.includes("engineering")) {
        if (!offDept.includes("engineering") && !offDept.includes("infrastructure")) return false;
      } else if (df.includes("sachivalayam")) {
        if (!offDept.includes("sachivalayam") && !officer.level.includes("Village")) return false;
      } else if (officer.department !== deptFilter) {
        return false;
      }
    }
    // Search query
    if (query) {
      const matchName = officer.name.toLowerCase().includes(query);
      const matchDesig = officer.designation.toLowerCase().includes(query);
      const matchDept = (officer.department || "").toLowerCase().includes(query);
      const matchMandal = (officer.mandal || "").toLowerCase().includes(query);
      const matchJurisdiction = (officer.jurisdiction || "").toLowerCase().includes(query);
      const matchWork = (officer.workIn2026 || "").toLowerCase().includes(query);
      const matchPhone = (officer.phone || "").toLowerCase().includes(query) || (officer.mobile || "").toLowerCase().includes(query);
      
      // Also check if query matches any mapped village in this officer's mandal
      let matchVillage = false;
      for (const s of asrSachivalayams) {
        if (s.mandal === officer.mandal && s.mappedVillages.some(v => v.toLowerCase().includes(query))) {
          matchVillage = true;
          break;
        }
      }

      if (!matchName && !matchDesig && !matchDept && !matchMandal && !matchJurisdiction && !matchWork && !matchPhone && !matchVillage) {
        return false;
      }
    }
    return true;
  });

  // 2. FILTER SACHIVALAYAMS
  const filteredSachi = asrSachivalayams.filter(s => {
    // Mandal filter
    if (mandalFilter !== "ALL" && s.mandal !== mandalFilter) {
      return false;
    }
    // Search query
    if (query) {
      const matchName = s.name.toLowerCase().includes(query);
      const matchCode = s.code.toLowerCase().includes(query);
      const matchMandal = s.mandal.toLowerCase().includes(query);
      const matchHQ = s.headquarter.toLowerCase().includes(query);
      const matchVillage = s.mappedVillages.some(v => v.toLowerCase().includes(query));
      const matchWed = (s.wed?.name || "").toLowerCase().includes(query) || (s.wed?.phone || "").includes(query);
      const matchPs = (s.ps?.name || "").toLowerCase().includes(query) || (s.ps?.phone || "").includes(query);
      const matchVro = (s.vro?.name || "").toLowerCase().includes(query) || (s.vro?.phone || "").includes(query);
      const matchAnm = (s.anm?.name || "").toLowerCase().includes(query) || (s.anm?.phone || "").includes(query);
      const matchMahila = (s.mahilaPolice?.name || "").toLowerCase().includes(query) || (s.mahilaPolice?.phone || "").includes(query);

      if (!matchName && !matchCode && !matchMandal && !matchHQ && !matchVillage && !matchWed && !matchPs && !matchVro && !matchAnm && !matchMahila) {
        return false;
      }
    }
    return true;
  });

  // Update visible counts
  const visibleOfficersBadge = document.getElementById("dirVisibleCount");
  if (visibleOfficersBadge) visibleOfficersBadge.textContent = filteredOfficers.length;

  const visibleSachiBadge = document.getElementById("dirVisibleSachiCount");
  if (visibleSachiBadge) visibleSachiBadge.textContent = filteredSachi.length;

  const visibleVillagesCount = filteredSachi.reduce((acc, s) => acc + (s.mappedVillages ? s.mappedVillages.length : 0), 0);
  const visibleVillagesBadge = document.getElementById("dirVisibleVillagesCount");
  if (visibleVillagesBadge) visibleVillagesBadge.textContent = visibleVillagesCount;

  // 3. RENDER OFFICERS VIEW
  if (officersContainer) {
    officersContainer.innerHTML = "";
    if (filteredOfficers.length === 0) {
      officersContainer.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 48px; background: white; border-radius: 16px; border: 1px solid var(--border-light);">
          <p style="font-size: 16px; font-weight: 700; color: var(--text-main); margin-bottom: 6px;">No officers match your filter</p>
          <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 16px;">Try clearing search keywords or selecting "All 11 Agency Mandals".</p>
          <button type="button" class="btn btn-sm btn-outline" onclick="resetDirectoryFilters()">Reset Filters</button>
        </div>
      `;
    } else {
      filteredOfficers.forEach(officer => {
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
              <strong>Mandal:</strong>
              <span style="font-weight:700; color:var(--text-main);">${officer.mandal || "District HQ"}</span>
            </div>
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
            <a href="tel:${(officer.mobile || officer.phone || '').replace(/[^0-9+]/g, '')}" class="btn-contact btn-call" title="Call Official Contact">
              <span>📞 ${officer.mobile || officer.phone}</span>
            </a>
            <a href="mailto:${officer.email || ''}" class="btn-contact btn-email" title="Send Official Email">
              <span>✉️ ${officer.email || 'N/A'}</span>
            </a>
          </div>

          <div class="officer-work-box">
            <strong>Mandate & Key Responsibilities in 2026:</strong>
            <p>${officer.workIn2026}</p>
          </div>
        `;

        officersContainer.appendChild(card);
      });
    }
  }

  // 4. RENDER GRAMA SACHIVALAYAMS VIEW
  if (sachiContainer) {
    sachiContainer.innerHTML = "";
    if (filteredSachi.length === 0) {
      sachiContainer.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 48px; background: white; border-radius: 16px; border: 1px solid var(--border-light);">
          <p style="font-size: 16px; font-weight: 700; color: var(--text-main); margin-bottom: 6px;">No Grama Sachivalayams match your search</p>
          <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 16px;">Try clearing search keywords or selecting "All 11 Agency Mandals".</p>
          <button type="button" class="btn btn-sm btn-outline" onclick="resetDirectoryFilters()">Reset Filters</button>
        </div>
      `;
    } else {
      filteredSachi.forEach(s => {
        const card = document.createElement("div");
        card.className = "sachivalayam-card";

        // Render mapped villages tags
        const villageTagsHtml = s.mappedVillages.map(v => {
          const isHQ = v.toLowerCase() === s.headquarter.toLowerCase();
          const isMatch = query && v.toLowerCase().includes(query);
          return `<span class="village-tag ${isHQ ? 'village-tag-hq' : ''} ${isMatch ? 'highlight' : ''}" title="${isHQ ? 'Headquarter Village' : 'Mapped Tribal Habitation'}">🏡 ${v}${isHQ ? ' (HQ)' : ''}</span>`;
        }).join('');

        card.innerHTML = `
          <div class="sachi-card-head">
            <div class="sachi-title-box">
              <h3>🏛️ ${s.name}</h3>
              <div class="sachi-meta-row">
                <span class="sachi-code-badge">${s.code}</span>
                <span class="sachi-mandal-badge">📍 ${s.mandal} Mandal</span>
                <span class="sachi-hq-badge">HQ: ${s.headquarter}</span>
                <span class="sachi-pop-badge">👥 Pop: ${s.population} (${s.households} Families)</span>
              </div>
            </div>
          </div>

          <!-- Mapped Villages & Tribal Habitations -->
          <div class="mapped-villages-box">
            <div class="mapped-villages-title">
              <span>🗺️ Mapped Villages & Tribal Habitations (${s.mappedVillages.length} Villages):</span>
            </div>
            <div class="village-tags-wrap">
              ${villageTagsHtml}
            </div>
          </div>

          <!-- Assigned Village Functionaries -->
          <div class="sachi-officers-section">
            <div class="sachi-officers-title">Assigned Village Functionaries (2026 Contacts):</div>
            <div class="sachi-officer-row">
              <!-- Welfare & Education Assistant (W&ED) -->
              <div class="sachi-officer-pill">
                <div class="sachi-officer-info">
                  <span class="sachi-officer-role">🎓 Welfare & Education Assistant (W&ED)</span>
                  <span class="sachi-officer-name">${s.wed?.name || "Vacant"}</span>
                  <span class="sachi-officer-desc">${s.wed?.role || ""}</span>
                </div>
                <a href="tel:${(s.wed?.phone || '').replace(/[^0-9+]/g, '')}" class="sachi-officer-call" title="Call Welfare & Education Assistant">
                  <span>📞 ${s.wed?.phone || 'N/A'}</span>
                </a>
              </div>

              <!-- Panchayat Secretary -->
              <div class="sachi-officer-pill">
                <div class="sachi-officer-info">
                  <span class="sachi-officer-role" style="color:#2563eb;">🏛️ Panchayat Secretary</span>
                  <span class="sachi-officer-name">${s.ps?.name || "Vacant"}</span>
                  <span class="sachi-officer-desc">${s.ps?.role || ""}</span>
                </div>
                <a href="tel:${(s.ps?.phone || '').replace(/[^0-9+]/g, '')}" class="sachi-officer-call" title="Call Panchayat Secretary">
                  <span>📞 ${s.ps?.phone || 'N/A'}</span>
                </a>
              </div>

              <!-- Village Revenue Officer -->
              <div class="sachi-officer-pill">
                <div class="sachi-officer-info">
                  <span class="sachi-officer-role" style="color:#b45309;">📜 Village Revenue Officer (VRO)</span>
                  <span class="sachi-officer-name">${s.vro?.name || "Vacant"}</span>
                  <span class="sachi-officer-desc">${s.vro?.role || ""}</span>
                </div>
                <a href="tel:${(s.vro?.phone || '').replace(/[^0-9+]/g, '')}" class="sachi-officer-call" title="Call VRO">
                  <span>📞 ${s.vro?.phone || 'N/A'}</span>
                </a>
              </div>

              <!-- Health Clinic ANM -->
              <div class="sachi-officer-pill">
                <div class="sachi-officer-info">
                  <span class="sachi-officer-role" style="color:#dc2626;">💉 Village Clinic ANM & Health Worker</span>
                  <span class="sachi-officer-name">${s.anm?.name || "Vacant"}</span>
                  <span class="sachi-officer-desc">${s.anm?.role || ""}</span>
                </div>
                <a href="tel:${(s.anm?.phone || '').replace(/[^0-9+]/g, '')}" class="sachi-officer-call" title="Call ANM">
                  <span>📞 ${s.anm?.phone || 'N/A'}</span>
                </a>
              </div>

              <!-- Mahila Police -->
              <div class="sachi-officer-pill">
                <div class="sachi-officer-info">
                  <span class="sachi-officer-role" style="color:#7c3aed;">🛡️ Mahila Police / Women Protection</span>
                  <span class="sachi-officer-name">${s.mahilaPolice?.name || "Vacant"}</span>
                  <span class="sachi-officer-desc">${s.mahilaPolice?.role || ""}</span>
                </div>
                <a href="tel:${(s.mahilaPolice?.phone || '').replace(/[^0-9+]/g, '')}" class="sachi-officer-call" title="Call Mahila Police">
                  <span>📞 ${s.mahilaPolice?.phone || 'N/A'}</span>
                </a>
              </div>
            </div>
          </div>
        `;

        sachiContainer.appendChild(card);
      });
    }
  }
}

function filterDirectoryLevel(level, element) {
  selectedDirectoryLevel = level;
  document.querySelectorAll(".directory-level-tabs .dir-tab").forEach(tab => tab.classList.remove("active"));
  if (element) element.classList.add("active");
  renderAsrDirectory();
}

function resetDirectoryFilters() {
  selectedDirectoryLevel = "ALL";
  selectedDirectoryMandal = "ALL";
  
  const searchInput = document.getElementById("dirSearchInput");
  if (searchInput) searchInput.value = "";
  
  const mandalSelect = document.getElementById("dirMandalSelect");
  if (mandalSelect) mandalSelect.value = "ALL";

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
    ["Officer ID", "Officer Name", "Designation", "Administrative Level", "Mandal", "Department", "Jurisdiction", "Office Location", "Office Phone", "Mobile / CUG", "Official Email", "Work & Responsibilities in 2026"]
  ];

  asrOfficers.forEach(o => {
    rows.push([
      o.id,
      o.name,
      o.designation,
      o.level,
      o.mandal || "",
      o.department,
      o.jurisdiction,
      o.officeLocation,
      o.phone || "",
      o.mobile || "",
      o.email || "",
      o.workIn2026 || ""
    ]);
  });

  exportArrayToCSV(rows, "ASR_District_ITDA_Officers_Directory_2026.csv");
}

function exportSachivalayamCSV() {
  const rows = [
    ["Sachivalayam Code", "Sachivalayam Name", "Mandal", "Headquarter Village", "Total Mapped Villages", "Mapped Villages List", "Approx Population", "Households", "Welfare & Education Assistant", "W&ED Phone", "W&ED Email", "Panchayat Secretary", "PS Phone", "VRO Name", "VRO Phone", "Health ANM", "ANM Phone", "Mahila Police", "Mahila Police Phone"]
  ];

  asrSachivalayams.forEach(s => {
    rows.push([
      s.code,
      s.name,
      s.mandal,
      s.headquarter,
      s.mappedVillages.length,
      s.mappedVillages.join("; "),
      s.population,
      s.households,
      s.wed?.name || "",
      s.wed?.phone || "",
      s.wed?.email || "",
      s.ps?.name || "",
      s.ps?.phone || "",
      s.vro?.name || "",
      s.vro?.phone || "",
      s.anm?.name || "",
      s.anm?.phone || "",
      s.mahilaPolice?.name || "",
      s.mahilaPolice?.phone || ""
    ]);
  });

  exportArrayToCSV(rows, "ASR_Grama_Sachivalayams_and_Villages_2026.csv");
}

function getFallbackAsrOfficers() {
  return [
  {
    "id": "OFF-001",
    "name": "Sri N. Chandrababu Naidu",
    "designation": "Hon'ble Chief Minister, Govt of Andhra Pradesh",
    "level": "State",
    "mandal": "District HQ / State",
    "department": "District Administration & Revenue",
    "jurisdiction": "State of Andhra Pradesh (Head of Administration)",
    "officeLocation": "AP Secretariat, 1st Block, Velagapudi, Amaravati",
    "phone": "0863-2441521",
    "mobile": "+91 94401 10001",
    "email": "cm@ap.gov.in",
    "workIn2026": "Apex governance, monitoring Swarna Andhra 2047 tribal roadmap, ITDA development mission, remote agency internet connectivity and student skill hubs."
  },
  {
    "id": "OFF-002",
    "name": "Sri Pawan Kalyan",
    "designation": "Hon'ble Deputy Chief Minister & Minister for Panchayat Raj & Rural Dev",
    "level": "State",
    "mandal": "District HQ / State",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Panchayat Raj, Rural Water Supply, Forest & Environment, AP",
    "officeLocation": "AP Secretariat, 2nd Block, Velagapudi, Amaravati",
    "phone": "0863-2441525",
    "mobile": "+91 94401 10002",
    "email": "deputycm-pr@ap.gov.in",
    "workIn2026": "Panchayat Raj empowerment in 5th Schedule agency areas, Jal Jeevan Mission safe drinking water in every tribal hamlet, rural roads and environmental protection in agency tracts."
  },
  {
    "id": "OFF-003",
    "name": "Smt. Gummadi Sandhya Rani",
    "designation": "Hon'ble Minister for Tribal Welfare & Women Empowerment",
    "level": "State",
    "mandal": "District HQ / State",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Welfare Department, Govt of Andhra Pradesh",
    "officeLocation": "AP Secretariat, 4th Block, Velagapudi, Amaravati",
    "phone": "0863-2441540",
    "mobile": "+91 94401 10005",
    "email": "min-tribalwelfare@ap.gov.in",
    "workIn2026": "Policy direction for 11 ITDAs, supervision of 400+ Tribal Ashram Schools, Post-Matric hostels, Jagananna Vidya Deevena & Vasathi Deevena scholarship distribution, overcoming leadership vacancies."
  },
  {
    "id": "OFF-004",
    "name": "Sri K. Sasidhar, IAS",
    "designation": "Principal Secretary to Government, Tribal Welfare Dept",
    "level": "State",
    "mandal": "District HQ / State",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Welfare Administration, Andhra Pradesh",
    "officeLocation": "4th Block, AP Secretariat, Velagapudi",
    "phone": "0863-2444555",
    "mobile": "+91 94901 55001",
    "email": "prlsecy-tw@ap.gov.in",
    "workIn2026": "Tribal Sub-Plan allocations, recruitment of teachers and wardens for agency schools, tribal healthcare infrastructure upgrades."
  },
  {
    "id": "OFF-005",
    "name": "Sri Praveen Kumar, IAS",
    "designation": "Commissioner of Tribal Welfare, AP",
    "level": "State",
    "mandal": "District HQ / State",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Statewide Directorate of Tribal Welfare",
    "officeLocation": "Tribal Welfare Bhavan, Tadepalli, Guntur Dist",
    "phone": "0866-2575522",
    "mobile": "+91 94901 55002",
    "email": "director-tw@ap.gov.in",
    "workIn2026": "Operational rollout of Smart Attendance in tribal institutions, supply of nutritious diet in hostels, execution of Special Central Assistance projects."
  },
  {
    "id": "OFF-006",
    "name": "Smt. T. Nishanthi, IAS",
    "designation": "District Collector & District Magistrate",
    "level": "District",
    "mandal": "District HQ / State",
    "department": "District Administration & Revenue",
    "jurisdiction": "Alluri Sitharama Raju (ASR) District (Entire 11 Mandals & Rampachodavaram)",
    "officeLocation": "District Collectorate, Paderu - 531024",
    "phone": "08935-293448",
    "mobile": "+91 94910 61201",
    "email": "collector-alluri@ap.gov.in",
    "workIn2026": "Head of District Administration, overall coordination of 11 ITDA agency mandals, disaster relief, law and order, and public grievance redressal."
  },
  {
    "id": "OFF-007",
    "name": "Smt. Pooja Tirumani, IAS",
    "designation": "Joint Collector & Additional District Magistrate",
    "level": "District",
    "mandal": "District HQ / State",
    "department": "District Administration & Revenue",
    "jurisdiction": "ASR District",
    "officeLocation": "Collectorate, Paderu",
    "phone": "08935-293450",
    "mobile": "+91 90147 90402",
    "email": "jc-alluri@ap.gov.in",
    "workIn2026": "Public Distribution System (PDS) in remote agency villages, welfare scheme disbursements, land administration, and rural development programs."
  },
  {
    "id": "OFF-008",
    "name": "Sri Amit Bardar, IPS",
    "designation": "Superintendent of Police (SP)",
    "level": "District",
    "mandal": "District HQ / State",
    "department": "Police & Law Enforcement",
    "jurisdiction": "ASR District Police Division",
    "officeLocation": "District Police Office, Paderu",
    "phone": "08931-250233",
    "mobile": "+91 94407 96002",
    "email": "sp-alluri@appolice.gov.in",
    "workIn2026": "Agency policing, border surveillance with Odisha, combating illicit ganja cultivation via Operation Parivarthana, tribal community policing."
  },
  {
    "id": "OFF-009",
    "name": "Sri K. Sanyasi Rao",
    "designation": "District Revenue Officer (DRO)",
    "level": "District",
    "mandal": "District HQ / State",
    "department": "District Administration & Revenue",
    "jurisdiction": "Revenue Administration, ASR District",
    "officeLocation": "Collectorate, Paderu",
    "phone": "08935-293452",
    "mobile": "+91 94910 61203",
    "email": "dro-alluri@ap.gov.in",
    "workIn2026": "Land records digitization under 1/70 Act, settlement of podu lands, RoFR patta distributions, coordination with Tahsildars across all 11 mandals."
  },
  {
    "id": "OFF-010",
    "name": "Dr. Jamal Basha",
    "designation": "District Medical & Health Officer (DM&HO)",
    "level": "District",
    "mandal": "District HQ / State",
    "department": "Health & Medical",
    "jurisdiction": "All CHCs, PHCs and Village Clinics in ASR District",
    "officeLocation": "District Health Complex, Paderu",
    "phone": "08935-250230",
    "mobile": "+91 94408 14002",
    "email": "dmho-alluri@ap.gov.in",
    "workIn2026": "Eradication of seasonal fevers (malaria/dengue), tracking sickle cell anemia among tribal students, 104/108 mobile clinics, maternal death reduction."
  },
  {
    "id": "OFF-011",
    "name": "Sri M. Brahmaji",
    "designation": "District Educational Officer (DEO)",
    "level": "District",
    "mandal": "District HQ / State",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Schools (Govt, ZP, MP) in ASR District",
    "officeLocation": "DEO Office, Near Tala-Singi, Paderu",
    "phone": "08935-250244",
    "mobile": "+91 94409 05002",
    "email": "deo-alluri@ap.gov.in",
    "workIn2026": "Supervision of 10th class public exams, teacher rationalization in agency areas, midday meal quality audits, integration of smart attendance."
  },
  {
    "id": "OFF-012",
    "name": "Sri P. Sitaramarao",
    "designation": "District Panchayat Officer (DPO)",
    "level": "District",
    "mandal": "District HQ / State",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "245+ Gram Panchayats across ASR District",
    "officeLocation": "Panchayat Bhavan, Paderu",
    "phone": "08935-250255",
    "mobile": "+91 94409 06002",
    "email": "dpo-alluri@ap.gov.in",
    "workIn2026": "Monitoring Grama Sachivalayams, civic amenities in tribal habitations, solid waste management, drinking water sanitation."
  },
  {
    "id": "OFF-013",
    "name": "Sri K. Muralikrishna",
    "designation": "Project Director (PD), DRDA",
    "level": "District",
    "mandal": "District HQ / State",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "ASR District",
    "officeLocation": "DRDA Complex, Paderu",
    "phone": "08935-250266",
    "mobile": "+91 94409 07002",
    "email": "pddrda-alluri@ap.gov.in",
    "workIn2026": "YSR Asara, Sunna Vaddi, self-help groups (SHG) micro-finance for tribal women, Araku organic coffee marketing."
  },
  {
    "id": "OFF-014",
    "name": "Sri Aditya Verma, IAS",
    "designation": "Project Officer (PO), ITDA Paderu",
    "level": "ITDA",
    "mandal": "District HQ / State",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Paderu ITDA (11 Scheduled Agency Mandals)",
    "officeLocation": "ITDA Administrative Complex, Paderu",
    "phone": "08935-250222",
    "mobile": "+91 94909 57002",
    "email": "poitda-paderu@ap.gov.in",
    "workIn2026": "Single-line administrative head for tribal development, execution of tribal sub-plan, supervision of Ashram schools, Post-Matric hostels, and student welfare portals."
  },
  {
    "id": "OFF-015",
    "name": "Sri Ch. Venkateswara Rao",
    "designation": "Assistant Project Officer (APO - Education)",
    "level": "ITDA",
    "mandal": "District HQ / State",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Ashram Schools & Hostels in Paderu ITDA",
    "officeLocation": "ITDA Complex, Paderu",
    "phone": "08935-250225",
    "mobile": "+91 94909 57005",
    "email": "apoedu-paderu@ap.gov.in",
    "workIn2026": "Daily tracking of student attendance across 240+ tribal hostels, student scholarship verification, mess inspections, SSC exam special coaching."
  },
  {
    "id": "OFF-016",
    "name": "Sri K. Prabhakar Rao",
    "designation": "Assistant Project Officer (APO - General)",
    "level": "ITDA",
    "mandal": "District HQ / State",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "ITDA Paderu Jurisdiction",
    "officeLocation": "ITDA Complex, Paderu",
    "phone": "08935-250226",
    "mobile": "+91 94909 57006",
    "email": "apogen-paderu@ap.gov.in",
    "workIn2026": "Establishment, budget allocation, land transfers, coordination of special central assistance (SCA) for tribal villages."
  },
  {
    "id": "OFF-017",
    "name": "Sri G. Vijaya Kumar",
    "designation": "Deputy Director (DD), Tribal Welfare",
    "level": "ITDA",
    "mandal": "District HQ / State",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "11 Agency Mandals of Paderu ITDA",
    "officeLocation": "Tribal Welfare Bhavan, ITDA Road, Paderu",
    "phone": "08935-250228",
    "mobile": "+91 94909 57008",
    "email": "ddtw-paderu@ap.gov.in",
    "workIn2026": "Hostel admissions, distribution of student uniforms, textbooks, notebook kits, sanction of pre-matric and post-matric tribal scholarships."
  },
  {
    "id": "OFF-018",
    "name": "Er. K. Venkata Ramana",
    "designation": "Executive Engineer (EE), Tribal Welfare Engineering Dept (TWED)",
    "level": "ITDA",
    "mandal": "District HQ / State",
    "department": "Engineering & Infrastructure",
    "jurisdiction": "Tribal Engineering Works, Paderu ITDA",
    "officeLocation": "TWED Division Office, Paderu",
    "phone": "08935-250235",
    "mobile": "+91 94909 57010",
    "email": "eetwed-paderu@ap.gov.in",
    "workIn2026": "Construction of modern Tribal Model Residential Schools, hostel building renovations, bridge and ghat road infrastructure in remote valleys."
  },
  {
    "id": "OFF-019",
    "name": "Er. M. Sanyasirao",
    "designation": "Executive Engineer (EE), Panchayat Raj Engineering Division",
    "level": "ITDA",
    "mandal": "District HQ / State",
    "department": "Engineering & Infrastructure",
    "jurisdiction": "Rural Roads & Buildings, ASR Agency",
    "officeLocation": "PR Division Office, Paderu",
    "phone": "08935-250238",
    "mobile": "+91 94909 57012",
    "email": "eepr-paderu@ap.gov.in",
    "workIn2026": "All-weather connectivity to unreached tribal habitations under PMGSY, Sachivalayam building constructions."
  },
  {
    "id": "OFF-020",
    "name": "Er. S. Appala Naidu",
    "designation": "Executive Engineer (EE), Rural Water Supply & Sanitation (RWSS)",
    "level": "ITDA",
    "mandal": "District HQ / State",
    "department": "Engineering & Infrastructure",
    "jurisdiction": "Rural Water Schemes, 11 Mandals",
    "officeLocation": "RWSS Division Office, Paderu",
    "phone": "08935-250240",
    "mobile": "+91 94909 57014",
    "email": "eerwss-paderu@ap.gov.in",
    "workIn2026": "Providing piped water to every tribal school and hostel through gravity flow schemes and solar pumps."
  },
  {
    "id": "OFF-021",
    "name": "Sri N. Trinadha Rao",
    "designation": "District Tribal Welfare Officer (DTWO)",
    "level": "ITDA",
    "mandal": "District HQ / State",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "ASR District",
    "officeLocation": "Tribal Welfare Office, Paderu",
    "phone": "08935-250242",
    "mobile": "+91 94909 57016",
    "email": "dtwo-alluri@ap.gov.in",
    "workIn2026": "Welfare scheme disbursement, checking biometric attendance percentage for student grants, monitoring hostel amenities."
  },
  {
    "id": "OFF-022",
    "name": "Sri B. Rahul, IAS",
    "designation": "Sub-Collector & Sub-Divisional Magistrate",
    "level": "Division",
    "mandal": "Paderu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Paderu Revenue Division (Paderu, Araku, Ananthagiri, Dumbriguda, Hukumpeta, Pedabayalu, Munchingiputtu, G. Madugula)",
    "officeLocation": "Sub-Collector Office, Paderu",
    "phone": "08935-250220",
    "mobile": "+91 94910 61202",
    "email": "subcollector-paderu@ap.gov.in",
    "workIn2026": "Sub-divisional revenue administration, inquiry into 1/70 land alienation cases, appeal hearings on tribal land disputes, inspections of educational institutions."
  },
  {
    "id": "OFF-023",
    "name": "Sri G. Swaminathan, IAS",
    "designation": "Sub-Collector & Sub-Divisional Magistrate",
    "level": "Division",
    "mandal": "District HQ / State",
    "department": "District Administration & Revenue",
    "jurisdiction": "Rampachodavaram Revenue Division",
    "officeLocation": "Sub-Collectorate, Rampachodavaram",
    "phone": "08864-243222",
    "mobile": "+91 94910 61205",
    "email": "subcollector-rampa@ap.gov.in",
    "workIn2026": "Revenue administration in Godavari agency tract, Polavaram submergence tribal rehabilitation, land settlements."
  },
  {
    "id": "OFF-024",
    "name": "Sri K. Subbaraju",
    "designation": "Sub-Divisional Police Officer (SDPO / DSP)",
    "level": "Division",
    "mandal": "Paderu",
    "department": "Police & Law Enforcement",
    "jurisdiction": "Paderu Police Sub-Division (Paderu, Hukumpeta, Pedabayalu, Munchingiputtu, G. Madugula)",
    "officeLocation": "SDPO Office, Police Barracks Road, Paderu",
    "phone": "08935-250223",
    "mobile": "+91 94407 96003",
    "email": "dsp-paderu@appolice.gov.in",
    "workIn2026": "Law and order in central agency mandals, security for tribal welfare student campuses, anti-narcotics enforcement."
  },
  {
    "id": "OFF-025",
    "name": "Sri V. Trinadha Rao",
    "designation": "Sub-Divisional Police Officer (SDPO / DSP)",
    "level": "Division",
    "mandal": "Chintapalli",
    "department": "Police & Law Enforcement",
    "jurisdiction": "Chintapalli Police Sub-Division (Chintapalli, G.K. Veedhi, Koyyuru)",
    "officeLocation": "SDPO Office, Chintapalli",
    "phone": "08937-252223",
    "mobile": "+91 94407 96004",
    "email": "dsp-chintapalli@appolice.gov.in",
    "workIn2026": "Border security, anti-ganja raids, protection of students in remote forest settlements, surveillance on highways."
  },
  {
    "id": "OFF-026",
    "name": "Sri G. Satyanarayana",
    "designation": "Mandal Parishad Development Officer (MPDO)",
    "level": "Mandalam",
    "mandal": "Paderu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Paderu Mandal Parishad",
    "officeLocation": "MPDO Office, Paderu Mandal HQ",
    "phone": "+91 94909 57101",
    "mobile": "+91 94909 57101",
    "email": "mpdo-paderu@ap.gov.in",
    "workIn2026": "Administrative head of Mandal Parishad, monitoring all Grama Sachivalayams in Paderu, execution of MGNREGS rural works, tribal village development plans."
  },
  {
    "id": "OFF-027",
    "name": "Sri M. Appala Swamy",
    "designation": "Tahsildar & Mandal Executive Magistrate",
    "level": "Mandalam",
    "mandal": "Paderu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Paderu Mandal Revenue Area",
    "officeLocation": "Tahsildar Office, Paderu",
    "phone": "+91 94910 61211",
    "mobile": "+91 94910 61211",
    "email": "tah-paderu@ap.gov.in",
    "workIn2026": "Mandal executive magisterial duties, strict 1/70 land alienation act protection, issuance of digital tribal caste & income certificates for students, RoFR title deeds."
  },
  {
    "id": "OFF-028",
    "name": "Sri K. Rama Murthy",
    "designation": "Mandal Educational Officer (MEO)",
    "level": "Mandalam",
    "mandal": "Paderu",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Schools & Educational Hubs in Paderu Mandal",
    "officeLocation": "MEO Office, Paderu",
    "phone": "+91 94409 05101",
    "mobile": "+91 94409 05101",
    "email": "meo-paderu@ap.gov.in",
    "workIn2026": "Monitoring school attendance across Paderu, mid-day meal quality checks, teacher attendance, enforcing 75% attendance threshold for board exam eligibility."
  },
  {
    "id": "OFF-029",
    "name": "Sri S. Venkateswara Rao",
    "designation": "Assistant Tribal Welfare Officer (ATWO)",
    "level": "Mandalam",
    "mandal": "Paderu",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Hostels & Ashram Schools, Paderu Mandal",
    "officeLocation": "ATWO Office, Paderu",
    "phone": "+91 94909 57021",
    "mobile": "+91 94909 57021",
    "email": "atwo-paderu@ap.gov.in",
    "workIn2026": "Welfare management for tribal residential institutions, mess inspections, sanctioning student scholarship grants, and resolving hostel admission issues."
  },
  {
    "id": "OFF-030",
    "name": "Dr. Ch. Prasanth, MBBS",
    "designation": "Medical Officer",
    "level": "Mandalam",
    "mandal": "Paderu",
    "department": "Health & Medical",
    "jurisdiction": "Paderu District Area Hospital, Paderu Mandal",
    "officeLocation": "Paderu District Area Hospital",
    "phone": "+91 94408 14101",
    "mobile": "+91 94408 14101",
    "email": "mo-paderu@ap.gov.in",
    "workIn2026": "Supervising rural health, periodic health checkups of student hostel residents, managing emergency 108/104 ambulances, fever clinic protocols."
  },
  {
    "id": "OFF-031",
    "name": "Sri B. Srinivas, Circle Inspector",
    "designation": "Station House Officer (SHO / Police)",
    "level": "Mandalam",
    "mandal": "Paderu",
    "department": "Police & Law Enforcement",
    "jurisdiction": "Paderu Police Station Jurisdiction",
    "officeLocation": "Paderu Police Station",
    "phone": "+91 94407 96101",
    "mobile": "+91 94407 96101",
    "email": "sho-paderu@appolice.gov.in",
    "workIn2026": "Law & order, student transit safety on ghat roads, school campus protection, curbing illicit activities, community youth sports initiatives."
  },
  {
    "id": "OFF-032",
    "name": "Sri P. Kameswara Rao",
    "designation": "Mandal Parishad Development Officer (MPDO)",
    "level": "Mandalam",
    "mandal": "Araku Valley",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Araku Valley Mandal Parishad",
    "officeLocation": "MPDO Office, Araku Valley Mandal HQ",
    "phone": "+91 94909 57102",
    "mobile": "+91 94909 57102",
    "email": "mpdo-araku@ap.gov.in",
    "workIn2026": "Administrative head of Mandal Parishad, monitoring all Grama Sachivalayams in Araku Valley, execution of MGNREGS rural works, tribal village development plans."
  },
  {
    "id": "OFF-033",
    "name": "Sri B. Venkata Rao",
    "designation": "Tahsildar & Mandal Executive Magistrate",
    "level": "Mandalam",
    "mandal": "Araku Valley",
    "department": "District Administration & Revenue",
    "jurisdiction": "Araku Valley Mandal Revenue Area",
    "officeLocation": "Tahsildar Office, Araku Valley",
    "phone": "+91 94910 61212",
    "mobile": "+91 94910 61212",
    "email": "tah-araku@ap.gov.in",
    "workIn2026": "Mandal executive magisterial duties, strict 1/70 land alienation act protection, issuance of digital tribal caste & income certificates for students, RoFR title deeds."
  },
  {
    "id": "OFF-034",
    "name": "Smt. L. Sunitha",
    "designation": "Mandal Educational Officer (MEO)",
    "level": "Mandalam",
    "mandal": "Araku Valley",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Schools & Educational Hubs in Araku Valley Mandal",
    "officeLocation": "MEO Office, Araku Valley",
    "phone": "+91 94409 05102",
    "mobile": "+91 94409 05102",
    "email": "meo-araku@ap.gov.in",
    "workIn2026": "Monitoring school attendance across Araku Valley, mid-day meal quality checks, teacher attendance, enforcing 75% attendance threshold for board exam eligibility."
  },
  {
    "id": "OFF-035",
    "name": "Sri D. Someswara Rao",
    "designation": "Assistant Tribal Welfare Officer (ATWO)",
    "level": "Mandalam",
    "mandal": "Araku Valley",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Hostels & Ashram Schools, Araku Valley Mandal",
    "officeLocation": "ATWO Office, Araku Valley",
    "phone": "+91 94909 57022",
    "mobile": "+91 94909 57022",
    "email": "atwo-araku@ap.gov.in",
    "workIn2026": "Welfare management for tribal residential institutions, mess inspections, sanctioning student scholarship grants, and resolving hostel admission issues."
  },
  {
    "id": "OFF-036",
    "name": "Dr. K. Swetha, MBBS",
    "designation": "Medical Officer",
    "level": "Mandalam",
    "mandal": "Araku Valley",
    "department": "Health & Medical",
    "jurisdiction": "Araku Valley Community Health Centre (CHC), Araku Valley Mandal",
    "officeLocation": "Araku Valley Community Health Centre (CHC)",
    "phone": "+91 94408 14102",
    "mobile": "+91 94408 14102",
    "email": "mo-araku@ap.gov.in",
    "workIn2026": "Supervising rural health, periodic health checkups of student hostel residents, managing emergency 108/104 ambulances, fever clinic protocols."
  },
  {
    "id": "OFF-037",
    "name": "Sri T. Govinda Rao, Sub-Inspector",
    "designation": "Station House Officer (SHO / Police)",
    "level": "Mandalam",
    "mandal": "Araku Valley",
    "department": "Police & Law Enforcement",
    "jurisdiction": "Araku Valley Police Station Jurisdiction",
    "officeLocation": "Araku Valley Police Station",
    "phone": "+91 94407 96102",
    "mobile": "+91 94407 96102",
    "email": "sho-araku@appolice.gov.in",
    "workIn2026": "Law & order, student transit safety on ghat roads, school campus protection, curbing illicit activities, community youth sports initiatives."
  },
  {
    "id": "OFF-038",
    "name": "Sri M. Venkataramana",
    "designation": "Mandal Parishad Development Officer (MPDO)",
    "level": "Mandalam",
    "mandal": "Ananthagiri",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Ananthagiri Mandal Parishad",
    "officeLocation": "MPDO Office, Ananthagiri Mandal HQ",
    "phone": "+91 94909 57103",
    "mobile": "+91 94909 57103",
    "email": "mpdo-ananthagiri@ap.gov.in",
    "workIn2026": "Administrative head of Mandal Parishad, monitoring all Grama Sachivalayams in Ananthagiri, execution of MGNREGS rural works, tribal village development plans."
  },
  {
    "id": "OFF-039",
    "name": "Sri K. Demudu",
    "designation": "Tahsildar & Mandal Executive Magistrate",
    "level": "Mandalam",
    "mandal": "Ananthagiri",
    "department": "District Administration & Revenue",
    "jurisdiction": "Ananthagiri Mandal Revenue Area",
    "officeLocation": "Tahsildar Office, Ananthagiri",
    "phone": "+91 94910 61213",
    "mobile": "+91 94910 61213",
    "email": "tah-ananthagiri@ap.gov.in",
    "workIn2026": "Mandal executive magisterial duties, strict 1/70 land alienation act protection, issuance of digital tribal caste & income certificates for students, RoFR title deeds."
  },
  {
    "id": "OFF-040",
    "name": "Sri S. Appalaraju",
    "designation": "Mandal Educational Officer (MEO)",
    "level": "Mandalam",
    "mandal": "Ananthagiri",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Schools & Educational Hubs in Ananthagiri Mandal",
    "officeLocation": "MEO Office, Ananthagiri",
    "phone": "+91 94409 05103",
    "mobile": "+91 94409 05103",
    "email": "meo-ananthagiri@ap.gov.in",
    "workIn2026": "Monitoring school attendance across Ananthagiri, mid-day meal quality checks, teacher attendance, enforcing 75% attendance threshold for board exam eligibility."
  },
  {
    "id": "OFF-041",
    "name": "Sri T. Rambabu",
    "designation": "Assistant Tribal Welfare Officer (ATWO)",
    "level": "Mandalam",
    "mandal": "Ananthagiri",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Hostels & Ashram Schools, Ananthagiri Mandal",
    "officeLocation": "ATWO Office, Ananthagiri",
    "phone": "+91 94909 57023",
    "mobile": "+91 94909 57023",
    "email": "atwo-ananthagiri@ap.gov.in",
    "workIn2026": "Welfare management for tribal residential institutions, mess inspections, sanctioning student scholarship grants, and resolving hostel admission issues."
  },
  {
    "id": "OFF-042",
    "name": "Dr. N. Rajesh, MBBS",
    "designation": "Medical Officer",
    "level": "Mandalam",
    "mandal": "Ananthagiri",
    "department": "Health & Medical",
    "jurisdiction": "Ananthagiri Primary Health Centre, Ananthagiri Mandal",
    "officeLocation": "Ananthagiri Primary Health Centre",
    "phone": "+91 94408 14103",
    "mobile": "+91 94408 14103",
    "email": "mo-ananthagiri@ap.gov.in",
    "workIn2026": "Supervising rural health, periodic health checkups of student hostel residents, managing emergency 108/104 ambulances, fever clinic protocols."
  },
  {
    "id": "OFF-043",
    "name": "Sri P. Sanyasi Naidu, Sub-Inspector",
    "designation": "Station House Officer (SHO / Police)",
    "level": "Mandalam",
    "mandal": "Ananthagiri",
    "department": "Police & Law Enforcement",
    "jurisdiction": "Ananthagiri Police Station Jurisdiction",
    "officeLocation": "Ananthagiri Police Station",
    "phone": "+91 94407 96103",
    "mobile": "+91 94407 96103",
    "email": "sho-ananthagiri@appolice.gov.in",
    "workIn2026": "Law & order, student transit safety on ghat roads, school campus protection, curbing illicit activities, community youth sports initiatives."
  },
  {
    "id": "OFF-044",
    "name": "Sri S. Somulu",
    "designation": "Mandal Parishad Development Officer (MPDO)",
    "level": "Mandalam",
    "mandal": "Dumbriguda",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Dumbriguda Mandal Parishad",
    "officeLocation": "MPDO Office, Dumbriguda Mandal HQ",
    "phone": "+91 94909 57104",
    "mobile": "+91 94909 57104",
    "email": "mpdo-dumbriguda@ap.gov.in",
    "workIn2026": "Administrative head of Mandal Parishad, monitoring all Grama Sachivalayams in Dumbriguda, execution of MGNREGS rural works, tribal village development plans."
  },
  {
    "id": "OFF-045",
    "name": "Sri D. Jagannadham",
    "designation": "Tahsildar & Mandal Executive Magistrate",
    "level": "Mandalam",
    "mandal": "Dumbriguda",
    "department": "District Administration & Revenue",
    "jurisdiction": "Dumbriguda Mandal Revenue Area",
    "officeLocation": "Tahsildar Office, Dumbriguda",
    "phone": "+91 94910 61214",
    "mobile": "+91 94910 61214",
    "email": "tah-dumbriguda@ap.gov.in",
    "workIn2026": "Mandal executive magisterial duties, strict 1/70 land alienation act protection, issuance of digital tribal caste & income certificates for students, RoFR title deeds."
  },
  {
    "id": "OFF-046",
    "name": "Sri P. Dharma Rao",
    "designation": "Mandal Educational Officer (MEO)",
    "level": "Mandalam",
    "mandal": "Dumbriguda",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Schools & Educational Hubs in Dumbriguda Mandal",
    "officeLocation": "MEO Office, Dumbriguda",
    "phone": "+91 94409 05104",
    "mobile": "+91 94409 05104",
    "email": "meo-dumbriguda@ap.gov.in",
    "workIn2026": "Monitoring school attendance across Dumbriguda, mid-day meal quality checks, teacher attendance, enforcing 75% attendance threshold for board exam eligibility."
  },
  {
    "id": "OFF-047",
    "name": "Sri Ch. Sanyasirao",
    "designation": "Assistant Tribal Welfare Officer (ATWO)",
    "level": "Mandalam",
    "mandal": "Dumbriguda",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Hostels & Ashram Schools, Dumbriguda Mandal",
    "officeLocation": "ATWO Office, Dumbriguda",
    "phone": "+91 94909 57024",
    "mobile": "+91 94909 57024",
    "email": "atwo-dumbriguda@ap.gov.in",
    "workIn2026": "Welfare management for tribal residential institutions, mess inspections, sanctioning student scholarship grants, and resolving hostel admission issues."
  },
  {
    "id": "OFF-048",
    "name": "Dr. G. Pavani, MBBS",
    "designation": "Medical Officer",
    "level": "Mandalam",
    "mandal": "Dumbriguda",
    "department": "Health & Medical",
    "jurisdiction": "Dumbriguda Primary Health Centre, Dumbriguda Mandal",
    "officeLocation": "Dumbriguda Primary Health Centre",
    "phone": "+91 94408 14104",
    "mobile": "+91 94408 14104",
    "email": "mo-dumbriguda@ap.gov.in",
    "workIn2026": "Supervising rural health, periodic health checkups of student hostel residents, managing emergency 108/104 ambulances, fever clinic protocols."
  },
  {
    "id": "OFF-049",
    "name": "Sri M. Simhachalam, Sub-Inspector",
    "designation": "Station House Officer (SHO / Police)",
    "level": "Mandalam",
    "mandal": "Dumbriguda",
    "department": "Police & Law Enforcement",
    "jurisdiction": "Dumbriguda Police Station Jurisdiction",
    "officeLocation": "Dumbriguda Police Station",
    "phone": "+91 94407 96104",
    "mobile": "+91 94407 96104",
    "email": "sho-dumbriguda@appolice.gov.in",
    "workIn2026": "Law & order, student transit safety on ghat roads, school campus protection, curbing illicit activities, community youth sports initiatives."
  },
  {
    "id": "OFF-050",
    "name": "Sri B. Apparao",
    "designation": "Mandal Parishad Development Officer (MPDO)",
    "level": "Mandalam",
    "mandal": "Hukumpeta",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Hukumpeta Mandal Parishad",
    "officeLocation": "MPDO Office, Hukumpeta Mandal HQ",
    "phone": "+91 94909 57105",
    "mobile": "+91 94909 57105",
    "email": "mpdo-hukumpeta@ap.gov.in",
    "workIn2026": "Administrative head of Mandal Parishad, monitoring all Grama Sachivalayams in Hukumpeta, execution of MGNREGS rural works, tribal village development plans."
  },
  {
    "id": "OFF-051",
    "name": "Sri K. Trinadha Rao",
    "designation": "Tahsildar & Mandal Executive Magistrate",
    "level": "Mandalam",
    "mandal": "Hukumpeta",
    "department": "District Administration & Revenue",
    "jurisdiction": "Hukumpeta Mandal Revenue Area",
    "officeLocation": "Tahsildar Office, Hukumpeta",
    "phone": "+91 94910 61215",
    "mobile": "+91 94910 61215",
    "email": "tah-hukumpeta@ap.gov.in",
    "workIn2026": "Mandal executive magisterial duties, strict 1/70 land alienation act protection, issuance of digital tribal caste & income certificates for students, RoFR title deeds."
  },
  {
    "id": "OFF-052",
    "name": "Sri V. Somasekhar",
    "designation": "Mandal Educational Officer (MEO)",
    "level": "Mandalam",
    "mandal": "Hukumpeta",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Schools & Educational Hubs in Hukumpeta Mandal",
    "officeLocation": "MEO Office, Hukumpeta",
    "phone": "+91 94409 05105",
    "mobile": "+91 94409 05105",
    "email": "meo-hukumpeta@ap.gov.in",
    "workIn2026": "Monitoring school attendance across Hukumpeta, mid-day meal quality checks, teacher attendance, enforcing 75% attendance threshold for board exam eligibility."
  },
  {
    "id": "OFF-053",
    "name": "Sri G. Prasad",
    "designation": "Assistant Tribal Welfare Officer (ATWO)",
    "level": "Mandalam",
    "mandal": "Hukumpeta",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Hostels & Ashram Schools, Hukumpeta Mandal",
    "officeLocation": "ATWO Office, Hukumpeta",
    "phone": "+91 94909 57025",
    "mobile": "+91 94909 57025",
    "email": "atwo-hukumpeta@ap.gov.in",
    "workIn2026": "Welfare management for tribal residential institutions, mess inspections, sanctioning student scholarship grants, and resolving hostel admission issues."
  },
  {
    "id": "OFF-054",
    "name": "Dr. V. Suresh, MBBS",
    "designation": "Medical Officer",
    "level": "Mandalam",
    "mandal": "Hukumpeta",
    "department": "Health & Medical",
    "jurisdiction": "Hukumpeta Primary Health Centre, Hukumpeta Mandal",
    "officeLocation": "Hukumpeta Primary Health Centre",
    "phone": "+91 94408 14105",
    "mobile": "+91 94408 14105",
    "email": "mo-hukumpeta@ap.gov.in",
    "workIn2026": "Supervising rural health, periodic health checkups of student hostel residents, managing emergency 108/104 ambulances, fever clinic protocols."
  },
  {
    "id": "OFF-055",
    "name": "Sri S. Ramachandra Rao, Sub-Inspector",
    "designation": "Station House Officer (SHO / Police)",
    "level": "Mandalam",
    "mandal": "Hukumpeta",
    "department": "Police & Law Enforcement",
    "jurisdiction": "Hukumpeta Police Station Jurisdiction",
    "officeLocation": "Hukumpeta Police Station",
    "phone": "+91 94407 96105",
    "mobile": "+91 94407 96105",
    "email": "sho-hukumpeta@appolice.gov.in",
    "workIn2026": "Law & order, student transit safety on ghat roads, school campus protection, curbing illicit activities, community youth sports initiatives."
  },
  {
    "id": "OFF-056",
    "name": "Sri K. Govinda Rao",
    "designation": "Mandal Parishad Development Officer (MPDO)",
    "level": "Mandalam",
    "mandal": "Pedabayalu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Pedabayalu Mandal Parishad",
    "officeLocation": "MPDO Office, Pedabayalu Mandal HQ",
    "phone": "+91 94909 57106",
    "mobile": "+91 94909 57106",
    "email": "mpdo-pedabayalu@ap.gov.in",
    "workIn2026": "Administrative head of Mandal Parishad, monitoring all Grama Sachivalayams in Pedabayalu, execution of MGNREGS rural works, tribal village development plans."
  },
  {
    "id": "OFF-057",
    "name": "Sri P. Sriramulu",
    "designation": "Tahsildar & Mandal Executive Magistrate",
    "level": "Mandalam",
    "mandal": "Pedabayalu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Pedabayalu Mandal Revenue Area",
    "officeLocation": "Tahsildar Office, Pedabayalu",
    "phone": "+91 94910 61216",
    "mobile": "+91 94910 61216",
    "email": "tah-pedabayalu@ap.gov.in",
    "workIn2026": "Mandal executive magisterial duties, strict 1/70 land alienation act protection, issuance of digital tribal caste & income certificates for students, RoFR title deeds."
  },
  {
    "id": "OFF-058",
    "name": "Sri M. Suri Babu",
    "designation": "Mandal Educational Officer (MEO)",
    "level": "Mandalam",
    "mandal": "Pedabayalu",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Schools & Educational Hubs in Pedabayalu Mandal",
    "officeLocation": "MEO Office, Pedabayalu",
    "phone": "+91 94409 05106",
    "mobile": "+91 94409 05106",
    "email": "meo-pedabayalu@ap.gov.in",
    "workIn2026": "Monitoring school attendance across Pedabayalu, mid-day meal quality checks, teacher attendance, enforcing 75% attendance threshold for board exam eligibility."
  },
  {
    "id": "OFF-059",
    "name": "Sri T. Appala Swamy",
    "designation": "Assistant Tribal Welfare Officer (ATWO)",
    "level": "Mandalam",
    "mandal": "Pedabayalu",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Hostels & Ashram Schools, Pedabayalu Mandal",
    "officeLocation": "ATWO Office, Pedabayalu",
    "phone": "+91 94909 57026",
    "mobile": "+91 94909 57026",
    "email": "atwo-pedabayalu@ap.gov.in",
    "workIn2026": "Welfare management for tribal residential institutions, mess inspections, sanctioning student scholarship grants, and resolving hostel admission issues."
  },
  {
    "id": "OFF-060",
    "name": "Dr. B. Rohini, MBBS",
    "designation": "Medical Officer",
    "level": "Mandalam",
    "mandal": "Pedabayalu",
    "department": "Health & Medical",
    "jurisdiction": "Pedabayalu Primary Health Centre, Pedabayalu Mandal",
    "officeLocation": "Pedabayalu Primary Health Centre",
    "phone": "+91 94408 14106",
    "mobile": "+91 94408 14106",
    "email": "mo-pedabayalu@ap.gov.in",
    "workIn2026": "Supervising rural health, periodic health checkups of student hostel residents, managing emergency 108/104 ambulances, fever clinic protocols."
  },
  {
    "id": "OFF-061",
    "name": "Sri D. Trinadha, Sub-Inspector",
    "designation": "Station House Officer (SHO / Police)",
    "level": "Mandalam",
    "mandal": "Pedabayalu",
    "department": "Police & Law Enforcement",
    "jurisdiction": "Pedabayalu Police Station Jurisdiction",
    "officeLocation": "Pedabayalu Police Station",
    "phone": "+91 94407 96106",
    "mobile": "+91 94407 96106",
    "email": "sho-pedabayalu@appolice.gov.in",
    "workIn2026": "Law & order, student transit safety on ghat roads, school campus protection, curbing illicit activities, community youth sports initiatives."
  },
  {
    "id": "OFF-062",
    "name": "Sri S. Appala Naidu",
    "designation": "Mandal Parishad Development Officer (MPDO)",
    "level": "Mandalam",
    "mandal": "Munchingiputtu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Munchingiputtu Mandal Parishad",
    "officeLocation": "MPDO Office, Munchingiputtu Mandal HQ",
    "phone": "+91 94909 57107",
    "mobile": "+91 94909 57107",
    "email": "mpdo-munchingiputtu@ap.gov.in",
    "workIn2026": "Administrative head of Mandal Parishad, monitoring all Grama Sachivalayams in Munchingiputtu, execution of MGNREGS rural works, tribal village development plans."
  },
  {
    "id": "OFF-063",
    "name": "Sri M. Somulu",
    "designation": "Tahsildar & Mandal Executive Magistrate",
    "level": "Mandalam",
    "mandal": "Munchingiputtu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Munchingiputtu Mandal Revenue Area",
    "officeLocation": "Tahsildar Office, Munchingiputtu",
    "phone": "+91 94910 61217",
    "mobile": "+91 94910 61217",
    "email": "tah-munchingiputtu@ap.gov.in",
    "workIn2026": "Mandal executive magisterial duties, strict 1/70 land alienation act protection, issuance of digital tribal caste & income certificates for students, RoFR title deeds."
  },
  {
    "id": "OFF-064",
    "name": "Sri K. Lakshman Rao",
    "designation": "Mandal Educational Officer (MEO)",
    "level": "Mandalam",
    "mandal": "Munchingiputtu",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Schools & Educational Hubs in Munchingiputtu Mandal",
    "officeLocation": "MEO Office, Munchingiputtu",
    "phone": "+91 94409 05107",
    "mobile": "+91 94409 05107",
    "email": "meo-munchingiputtu@ap.gov.in",
    "workIn2026": "Monitoring school attendance across Munchingiputtu, mid-day meal quality checks, teacher attendance, enforcing 75% attendance threshold for board exam eligibility."
  },
  {
    "id": "OFF-065",
    "name": "Sri P. Dharma Rao",
    "designation": "Assistant Tribal Welfare Officer (ATWO)",
    "level": "Mandalam",
    "mandal": "Munchingiputtu",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Hostels & Ashram Schools, Munchingiputtu Mandal",
    "officeLocation": "ATWO Office, Munchingiputtu",
    "phone": "+91 94909 57027",
    "mobile": "+91 94909 57027",
    "email": "atwo-munchingiputtu@ap.gov.in",
    "workIn2026": "Welfare management for tribal residential institutions, mess inspections, sanctioning student scholarship grants, and resolving hostel admission issues."
  },
  {
    "id": "OFF-066",
    "name": "Dr. S. Karthik, MBBS",
    "designation": "Medical Officer",
    "level": "Mandalam",
    "mandal": "Munchingiputtu",
    "department": "Health & Medical",
    "jurisdiction": "Munchingiputtu Community Health Centre, Munchingiputtu Mandal",
    "officeLocation": "Munchingiputtu Community Health Centre",
    "phone": "+91 94408 14107",
    "mobile": "+91 94408 14107",
    "email": "mo-munchingiputtu@ap.gov.in",
    "workIn2026": "Supervising rural health, periodic health checkups of student hostel residents, managing emergency 108/104 ambulances, fever clinic protocols."
  },
  {
    "id": "OFF-067",
    "name": "Sri K. Demudu, Sub-Inspector",
    "designation": "Station House Officer (SHO / Police)",
    "level": "Mandalam",
    "mandal": "Munchingiputtu",
    "department": "Police & Law Enforcement",
    "jurisdiction": "Munchingiputtu Police Station Jurisdiction",
    "officeLocation": "Munchingiputtu Police Station",
    "phone": "+91 94407 96107",
    "mobile": "+91 94407 96107",
    "email": "sho-munchingiputtu@appolice.gov.in",
    "workIn2026": "Law & order, student transit safety on ghat roads, school campus protection, curbing illicit activities, community youth sports initiatives."
  },
  {
    "id": "OFF-068",
    "name": "Sri T. Jagannadha Rao",
    "designation": "Mandal Parishad Development Officer (MPDO)",
    "level": "Mandalam",
    "mandal": "G. Madugula",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "G. Madugula Mandal Parishad",
    "officeLocation": "MPDO Office, G. Madugula Mandal HQ",
    "phone": "+91 94909 57108",
    "mobile": "+91 94909 57108",
    "email": "mpdo-gmadugula@ap.gov.in",
    "workIn2026": "Administrative head of Mandal Parishad, monitoring all Grama Sachivalayams in G. Madugula, execution of MGNREGS rural works, tribal village development plans."
  },
  {
    "id": "OFF-069",
    "name": "Sri G. Venkata Rao",
    "designation": "Tahsildar & Mandal Executive Magistrate",
    "level": "Mandalam",
    "mandal": "G. Madugula",
    "department": "District Administration & Revenue",
    "jurisdiction": "G. Madugula Mandal Revenue Area",
    "officeLocation": "Tahsildar Office, G. Madugula",
    "phone": "+91 94910 61218",
    "mobile": "+91 94910 61218",
    "email": "tah-gmadugula@ap.gov.in",
    "workIn2026": "Mandal executive magisterial duties, strict 1/70 land alienation act protection, issuance of digital tribal caste & income certificates for students, RoFR title deeds."
  },
  {
    "id": "OFF-070",
    "name": "Sri B. Sanyasirao",
    "designation": "Mandal Educational Officer (MEO)",
    "level": "Mandalam",
    "mandal": "G. Madugula",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Schools & Educational Hubs in G. Madugula Mandal",
    "officeLocation": "MEO Office, G. Madugula",
    "phone": "+91 94409 05108",
    "mobile": "+91 94409 05108",
    "email": "meo-gmadugula@ap.gov.in",
    "workIn2026": "Monitoring school attendance across G. Madugula, mid-day meal quality checks, teacher attendance, enforcing 75% attendance threshold for board exam eligibility."
  },
  {
    "id": "OFF-071",
    "name": "Sri M. Appala Naidu",
    "designation": "Assistant Tribal Welfare Officer (ATWO)",
    "level": "Mandalam",
    "mandal": "G. Madugula",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Hostels & Ashram Schools, G. Madugula Mandal",
    "officeLocation": "ATWO Office, G. Madugula",
    "phone": "+91 94909 57028",
    "mobile": "+91 94909 57028",
    "email": "atwo-gmadugula@ap.gov.in",
    "workIn2026": "Welfare management for tribal residential institutions, mess inspections, sanctioning student scholarship grants, and resolving hostel admission issues."
  },
  {
    "id": "OFF-072",
    "name": "Dr. P. Haritha, MBBS",
    "designation": "Medical Officer",
    "level": "Mandalam",
    "mandal": "G. Madugula",
    "department": "Health & Medical",
    "jurisdiction": "G. Madugula Community Health Centre, G. Madugula Mandal",
    "officeLocation": "G. Madugula Community Health Centre",
    "phone": "+91 94408 14108",
    "mobile": "+91 94408 14108",
    "email": "mo-gmadugula@ap.gov.in",
    "workIn2026": "Supervising rural health, periodic health checkups of student hostel residents, managing emergency 108/104 ambulances, fever clinic protocols."
  },
  {
    "id": "OFF-073",
    "name": "Sri Ch. Suresh, Sub-Inspector",
    "designation": "Station House Officer (SHO / Police)",
    "level": "Mandalam",
    "mandal": "G. Madugula",
    "department": "Police & Law Enforcement",
    "jurisdiction": "G. Madugula Police Station Jurisdiction",
    "officeLocation": "G. Madugula Police Station",
    "phone": "+91 94407 96108",
    "mobile": "+91 94407 96108",
    "email": "sho-gmadugula@appolice.gov.in",
    "workIn2026": "Law & order, student transit safety on ghat roads, school campus protection, curbing illicit activities, community youth sports initiatives."
  },
  {
    "id": "OFF-074",
    "name": "Sri D. Satyanarayana",
    "designation": "Mandal Parishad Development Officer (MPDO)",
    "level": "Mandalam",
    "mandal": "Chintapalli",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Chintapalli Mandal Parishad",
    "officeLocation": "MPDO Office, Chintapalli Mandal HQ",
    "phone": "+91 94909 57109",
    "mobile": "+91 94909 57109",
    "email": "mpdo-chintapalli@ap.gov.in",
    "workIn2026": "Administrative head of Mandal Parishad, monitoring all Grama Sachivalayams in Chintapalli, execution of MGNREGS rural works, tribal village development plans."
  },
  {
    "id": "OFF-075",
    "name": "Sri S. Sanyasi Rao",
    "designation": "Tahsildar & Mandal Executive Magistrate",
    "level": "Mandalam",
    "mandal": "Chintapalli",
    "department": "District Administration & Revenue",
    "jurisdiction": "Chintapalli Mandal Revenue Area",
    "officeLocation": "Tahsildar Office, Chintapalli",
    "phone": "+91 94910 61219",
    "mobile": "+91 94910 61219",
    "email": "tah-chintapalli@ap.gov.in",
    "workIn2026": "Mandal executive magisterial duties, strict 1/70 land alienation act protection, issuance of digital tribal caste & income certificates for students, RoFR title deeds."
  },
  {
    "id": "OFF-076",
    "name": "Sri K. Venkata Subba Rao",
    "designation": "Mandal Educational Officer (MEO)",
    "level": "Mandalam",
    "mandal": "Chintapalli",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Schools & Educational Hubs in Chintapalli Mandal",
    "officeLocation": "MEO Office, Chintapalli",
    "phone": "+91 94409 05109",
    "mobile": "+91 94409 05109",
    "email": "meo-chintapalli@ap.gov.in",
    "workIn2026": "Monitoring school attendance across Chintapalli, mid-day meal quality checks, teacher attendance, enforcing 75% attendance threshold for board exam eligibility."
  },
  {
    "id": "OFF-077",
    "name": "Sri B. Anand Kumar",
    "designation": "Assistant Tribal Welfare Officer (ATWO)",
    "level": "Mandalam",
    "mandal": "Chintapalli",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Hostels & Ashram Schools, Chintapalli Mandal",
    "officeLocation": "ATWO Office, Chintapalli",
    "phone": "+91 94909 57029",
    "mobile": "+91 94909 57029",
    "email": "atwo-chintapalli@ap.gov.in",
    "workIn2026": "Welfare management for tribal residential institutions, mess inspections, sanctioning student scholarship grants, and resolving hostel admission issues."
  },
  {
    "id": "OFF-078",
    "name": "Dr. M. Sandhya, MBBS, MD",
    "designation": "Medical Officer",
    "level": "Mandalam",
    "mandal": "Chintapalli",
    "department": "Health & Medical",
    "jurisdiction": "Chintapalli 100-Bed Area Hospital, Chintapalli Mandal",
    "officeLocation": "Chintapalli 100-Bed Area Hospital",
    "phone": "+91 94408 14109",
    "mobile": "+91 94408 14109",
    "email": "mo-chintapalli@ap.gov.in",
    "workIn2026": "Supervising rural health, periodic health checkups of student hostel residents, managing emergency 108/104 ambulances, fever clinic protocols."
  },
  {
    "id": "OFF-079",
    "name": "Sri G. Mahesh, Circle Inspector",
    "designation": "Station House Officer (SHO / Police)",
    "level": "Mandalam",
    "mandal": "Chintapalli",
    "department": "Police & Law Enforcement",
    "jurisdiction": "Chintapalli Police Station Jurisdiction",
    "officeLocation": "Chintapalli Police Station",
    "phone": "+91 94407 96109",
    "mobile": "+91 94407 96109",
    "email": "sho-chintapalli@appolice.gov.in",
    "workIn2026": "Law & order, student transit safety on ghat roads, school campus protection, curbing illicit activities, community youth sports initiatives."
  },
  {
    "id": "OFF-080",
    "name": "Sri P. Nageswara Rao",
    "designation": "Mandal Parishad Development Officer (MPDO)",
    "level": "Mandalam",
    "mandal": "G.K. Veedhi",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "G.K. Veedhi Mandal Parishad",
    "officeLocation": "MPDO Office, G.K. Veedhi Mandal HQ",
    "phone": "+91 94909 57110",
    "mobile": "+91 94909 57110",
    "email": "mpdo-gkveedhi@ap.gov.in",
    "workIn2026": "Administrative head of Mandal Parishad, monitoring all Grama Sachivalayams in G.K. Veedhi, execution of MGNREGS rural works, tribal village development plans."
  },
  {
    "id": "OFF-081",
    "name": "Sri K. Appala Naidu",
    "designation": "Tahsildar & Mandal Executive Magistrate",
    "level": "Mandalam",
    "mandal": "G.K. Veedhi",
    "department": "District Administration & Revenue",
    "jurisdiction": "G.K. Veedhi Mandal Revenue Area",
    "officeLocation": "Tahsildar Office, G.K. Veedhi",
    "phone": "+91 94910 61220",
    "mobile": "+91 94910 61220",
    "email": "tah-gkveedhi@ap.gov.in",
    "workIn2026": "Mandal executive magisterial duties, strict 1/70 land alienation act protection, issuance of digital tribal caste & income certificates for students, RoFR title deeds."
  },
  {
    "id": "OFF-082",
    "name": "Sri M. Surya Prakash",
    "designation": "Mandal Educational Officer (MEO)",
    "level": "Mandalam",
    "mandal": "G.K. Veedhi",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Schools & Educational Hubs in G.K. Veedhi Mandal",
    "officeLocation": "MEO Office, G.K. Veedhi",
    "phone": "+91 94409 05110",
    "mobile": "+91 94409 05110",
    "email": "meo-gkveedhi@ap.gov.in",
    "workIn2026": "Monitoring school attendance across G.K. Veedhi, mid-day meal quality checks, teacher attendance, enforcing 75% attendance threshold for board exam eligibility."
  },
  {
    "id": "OFF-083",
    "name": "Sri B. Venkatesh",
    "designation": "Assistant Tribal Welfare Officer (ATWO)",
    "level": "Mandalam",
    "mandal": "G.K. Veedhi",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Hostels & Ashram Schools, G.K. Veedhi Mandal",
    "officeLocation": "ATWO Office, G.K. Veedhi",
    "phone": "+91 94909 57030",
    "mobile": "+91 94909 57030",
    "email": "atwo-gkveedhi@ap.gov.in",
    "workIn2026": "Welfare management for tribal residential institutions, mess inspections, sanctioning student scholarship grants, and resolving hostel admission issues."
  },
  {
    "id": "OFF-084",
    "name": "Dr. K. Anudeep, MBBS",
    "designation": "Medical Officer",
    "level": "Mandalam",
    "mandal": "G.K. Veedhi",
    "department": "Health & Medical",
    "jurisdiction": "G.K. Veedhi Primary Health Centre, G.K. Veedhi Mandal",
    "officeLocation": "G.K. Veedhi Primary Health Centre",
    "phone": "+91 94408 14110",
    "mobile": "+91 94408 14110",
    "email": "mo-gkveedhi@ap.gov.in",
    "workIn2026": "Supervising rural health, periodic health checkups of student hostel residents, managing emergency 108/104 ambulances, fever clinic protocols."
  },
  {
    "id": "OFF-085",
    "name": "Sri P. Sanyasi Rao, Sub-Inspector",
    "designation": "Station House Officer (SHO / Police)",
    "level": "Mandalam",
    "mandal": "G.K. Veedhi",
    "department": "Police & Law Enforcement",
    "jurisdiction": "G.K. Veedhi Police Station Jurisdiction",
    "officeLocation": "G.K. Veedhi Police Station",
    "phone": "+91 94407 96110",
    "mobile": "+91 94407 96110",
    "email": "sho-gkveedhi@appolice.gov.in",
    "workIn2026": "Law & order, student transit safety on ghat roads, school campus protection, curbing illicit activities, community youth sports initiatives."
  },
  {
    "id": "OFF-086",
    "name": "Sri M. Appalaraju",
    "designation": "Mandal Parishad Development Officer (MPDO)",
    "level": "Mandalam",
    "mandal": "Koyyuru",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Koyyuru Mandal Parishad",
    "officeLocation": "MPDO Office, Koyyuru Mandal HQ",
    "phone": "+91 94909 57111",
    "mobile": "+91 94909 57111",
    "email": "mpdo-koyyuru@ap.gov.in",
    "workIn2026": "Administrative head of Mandal Parishad, monitoring all Grama Sachivalayams in Koyyuru, execution of MGNREGS rural works, tribal village development plans."
  },
  {
    "id": "OFF-087",
    "name": "Sri K. Sanyasirao",
    "designation": "Tahsildar & Mandal Executive Magistrate",
    "level": "Mandalam",
    "mandal": "Koyyuru",
    "department": "District Administration & Revenue",
    "jurisdiction": "Koyyuru Mandal Revenue Area",
    "officeLocation": "Tahsildar Office, Koyyuru",
    "phone": "+91 94910 61221",
    "mobile": "+91 94910 61221",
    "email": "tah-koyyuru@ap.gov.in",
    "workIn2026": "Mandal executive magisterial duties, strict 1/70 land alienation act protection, issuance of digital tribal caste & income certificates for students, RoFR title deeds."
  },
  {
    "id": "OFF-088",
    "name": "Sri D. Someswara Rao",
    "designation": "Mandal Educational Officer (MEO)",
    "level": "Mandalam",
    "mandal": "Koyyuru",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "All Schools & Educational Hubs in Koyyuru Mandal",
    "officeLocation": "MEO Office, Koyyuru",
    "phone": "+91 94409 05111",
    "mobile": "+91 94409 05111",
    "email": "meo-koyyuru@ap.gov.in",
    "workIn2026": "Monitoring school attendance across Koyyuru, mid-day meal quality checks, teacher attendance, enforcing 75% attendance threshold for board exam eligibility."
  },
  {
    "id": "OFF-089",
    "name": "Sri G. Rambabu",
    "designation": "Assistant Tribal Welfare Officer (ATWO)",
    "level": "Mandalam",
    "mandal": "Koyyuru",
    "department": "Tribal Welfare & Education",
    "jurisdiction": "Tribal Hostels & Ashram Schools, Koyyuru Mandal",
    "officeLocation": "ATWO Office, Koyyuru",
    "phone": "+91 94909 57031",
    "mobile": "+91 94909 57031",
    "email": "atwo-koyyuru@ap.gov.in",
    "workIn2026": "Welfare management for tribal residential institutions, mess inspections, sanctioning student scholarship grants, and resolving hostel admission issues."
  },
  {
    "id": "OFF-090",
    "name": "Dr. T. Praveen, MBBS",
    "designation": "Medical Officer",
    "level": "Mandalam",
    "mandal": "Koyyuru",
    "department": "Health & Medical",
    "jurisdiction": "Koyyuru Primary Health Centre, Koyyuru Mandal",
    "officeLocation": "Koyyuru Primary Health Centre",
    "phone": "+91 94408 14111",
    "mobile": "+91 94408 14111",
    "email": "mo-koyyuru@ap.gov.in",
    "workIn2026": "Supervising rural health, periodic health checkups of student hostel residents, managing emergency 108/104 ambulances, fever clinic protocols."
  },
  {
    "id": "OFF-091",
    "name": "Sri K. Govinda Rao, Sub-Inspector",
    "designation": "Station House Officer (SHO / Police)",
    "level": "Mandalam",
    "mandal": "Koyyuru",
    "department": "Police & Law Enforcement",
    "jurisdiction": "Koyyuru Police Station Jurisdiction",
    "officeLocation": "Koyyuru Police Station",
    "phone": "+91 94407 96111",
    "mobile": "+91 94407 96111",
    "email": "sho-koyyuru@appolice.gov.in",
    "workIn2026": "Law & order, student transit safety on ghat roads, school campus protection, curbing illicit activities, community youth sports initiatives."
  },
  {
    "id": "OFF-092",
    "name": "Sri G. Rambabu",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Paderu Central Sachivalayam (Mapped Villages: Paderu, Modapalli, Kinthada...)",
    "officeLocation": "Paderu Central Sachivalayam Secretariat Building, Paderu",
    "phone": "+91 94909 57201",
    "mobile": "+91 94909 57201",
    "email": "wed-paderucentral@ap.gov.in",
    "workIn2026": "Biometric attendance verification, student hostel admissions, scholarship tracking for degree and polytechnic students. Headquarter: Paderu, covering 7 tribal habitations."
  },
  {
    "id": "OFF-093",
    "name": "Smt. K. Bhavani",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Paderu Central Sachivalayam Grama Panchayat",
    "officeLocation": "Paderu Central Sachivalayam Secretariat, Paderu",
    "phone": "+91 94909 57202",
    "mobile": "+91 94909 57202",
    "email": "ps-gs-pad-01@ap.gov.in",
    "workIn2026": "Urban-fringe Grama Panchayat sanitation, water supply, streetlight maintenance, issuing residence/income certificates. Serving population of 6,850 across 7 villages."
  },
  {
    "id": "OFF-094",
    "name": "Sri P. Sanyasi Rao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Paderu Central Sachivalayam Revenue Cluster",
    "officeLocation": "Paderu Central Sachivalayam Secretariat, Paderu",
    "phone": "+91 94909 57203",
    "mobile": "+91 94909 57203",
    "email": "vro-gs-pad-01@ap.gov.in",
    "workIn2026": "Revenue records, 1/70 Act land verification, RoFR tribal pattas mutation."
  },
  {
    "id": "OFF-095",
    "name": "Sri M. Naresh Kumar",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Minumuluru Grama Sachivalayam (Mapped Villages: Minumuluru, Dokuluru, Gompam...)",
    "officeLocation": "Minumuluru Grama Sachivalayam Secretariat Building, Minumuluru",
    "phone": "+91 94909 57211",
    "mobile": "+91 94909 57211",
    "email": "wed-minumuluru@ap.gov.in",
    "workIn2026": "Pre-matric & post-matric scholarship tracking, monitoring daily biometric attendance at Minumuluru Tribal Welfare School. Headquarter: Minumuluru, covering 7 tribal habitations."
  },
  {
    "id": "OFF-096",
    "name": "Sri D. Satyanarayana",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Minumuluru Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Minumuluru Grama Sachivalayam Secretariat, Minumuluru",
    "phone": "+91 94909 57212",
    "mobile": "+91 94909 57212",
    "email": "ps-gs-pad-02@ap.gov.in",
    "workIn2026": "Panchayat civic works, rural connectivity, gravity water supply execution. Serving population of 4,120 across 7 villages."
  },
  {
    "id": "OFF-097",
    "name": "Sri K. Appala Naidu",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Minumuluru Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Minumuluru Grama Sachivalayam Secretariat, Minumuluru",
    "phone": "+91 94909 57213",
    "mobile": "+91 94909 57213",
    "email": "vro-gs-pad-02@ap.gov.in",
    "workIn2026": "Land boundary surveys, forest clearance verification, issuing caste/community certificates."
  },
  {
    "id": "OFF-098",
    "name": "Kum. P. Anuradha",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Talasingi Grama Sachivalayam (Mapped Villages: Talasingi, Dallapalle, Koraputtu...)",
    "officeLocation": "Talasingi Grama Sachivalayam Secretariat Building, Talasingi",
    "phone": "+91 94909 57221",
    "mobile": "+91 94909 57221",
    "email": "wed-talasingi@ap.gov.in",
    "workIn2026": "Hostel admissions verification, Vidya Deevena fee reimbursement paperwork, attendance audits. Headquarter: Talasingi, covering 6 tribal habitations."
  },
  {
    "id": "OFF-099",
    "name": "Sri V. Govinda Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Talasingi Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Talasingi Grama Sachivalayam Secretariat, Talasingi",
    "phone": "+91 94909 57222",
    "mobile": "+91 94909 57222",
    "email": "ps-gs-pad-03@ap.gov.in",
    "workIn2026": "Jal Jeevan Mission drinking water taps, village cleanliness, solid waste collection. Serving population of 3,750 across 6 villages."
  },
  {
    "id": "OFF-100",
    "name": "Sri B. Venkata Rao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Talasingi Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Talasingi Grama Sachivalayam Secretariat, Talasingi",
    "phone": "+91 94909 57223",
    "mobile": "+91 94909 57223",
    "email": "vro-gs-pad-03@ap.gov.in",
    "workIn2026": "Land title validation under 5th Schedule, protection of tribal holdings against non-tribal transfer."
  },
  {
    "id": "OFF-101",
    "name": "Sri K. Simhachalam",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Sukuru Grama Sachivalayam (Mapped Villages: Sukuru, Kothavuru, Cheruvuveedhi...)",
    "officeLocation": "Sukuru Grama Sachivalayam Secretariat Building, Sukuru",
    "phone": "+91 94909 57231",
    "mobile": "+91 94909 57231",
    "email": "wed-sukuru@ap.gov.in",
    "workIn2026": "Student welfare grants, Vasathi Deevena lodging claims verification, out-of-school student identification. Headquarter: Sukuru, covering 6 tribal habitations."
  },
  {
    "id": "OFF-102",
    "name": "Sri G. Apparao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Sukuru Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Sukuru Grama Sachivalayam Secretariat, Sukuru",
    "phone": "+91 94909 57232",
    "mobile": "+91 94909 57232",
    "email": "ps-gs-pad-04@ap.gov.in",
    "workIn2026": "Gram Panchayat administration, drainage maintenance, solar light repairs. Serving population of 3,280 across 6 villages."
  },
  {
    "id": "OFF-103",
    "name": "Sri T. Jagannadham",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Sukuru Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Sukuru Grama Sachivalayam Secretariat, Sukuru",
    "phone": "+91 94909 57233",
    "mobile": "+91 94909 57233",
    "email": "vro-gs-pad-04@ap.gov.in",
    "workIn2026": "Adangal revenue entries, RoFR boundary demarcation, agricultural certificates."
  },
  {
    "id": "OFF-104",
    "name": "Sri L. Prasad",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Vanabhasingi Grama Sachivalayam (Mapped Villages: Vanabhasingi, Chinamuluru, Boddaputtu...)",
    "officeLocation": "Vanabhasingi Grama Sachivalayam Secretariat Building, Vanabhasingi",
    "phone": "+91 94909 57241",
    "mobile": "+91 94909 57241",
    "email": "wed-vanabhasingi@ap.gov.in",
    "workIn2026": "Hostel student attendance monitoring, transport allowance disbursement, academic support. Headquarter: Vanabhasingi, covering 6 tribal habitations."
  },
  {
    "id": "OFF-105",
    "name": "Sri S. Ramana",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Vanabhasingi Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Vanabhasingi Grama Sachivalayam Secretariat, Vanabhasingi",
    "phone": "+91 94909 57242",
    "mobile": "+91 94909 57242",
    "email": "ps-gs-pad-05@ap.gov.in",
    "workIn2026": "Village development works, NREGS coordination, civic sanitation. Serving population of 2,980 across 6 villages."
  },
  {
    "id": "OFF-106",
    "name": "Sri M. Krishnamurthy",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Paderu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Vanabhasingi Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Vanabhasingi Grama Sachivalayam Secretariat, Vanabhasingi",
    "phone": "+91 94909 57243",
    "mobile": "+91 94909 57243",
    "email": "vro-gs-pad-05@ap.gov.in",
    "workIn2026": "Tribal land records verification, patta distribution follow-ups."
  },
  {
    "id": "OFF-107",
    "name": "Sri P. Somasekhar",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Araku Valley",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Araku Central Sachivalayam (Mapped Villages: Araku, Ravvalaguda, Gandhinagar...)",
    "officeLocation": "Araku Central Sachivalayam Secretariat Building, Araku",
    "phone": "+91 94909 57251",
    "mobile": "+91 94909 57251",
    "email": "wed-aralucentral@ap.gov.in",
    "workIn2026": "Tribal Welfare Ashram school biometrics, Jagananna Vidya Deevena scholarship verification, hostel warden liaison. Headquarter: Araku, covering 6 tribal habitations."
  },
  {
    "id": "OFF-108",
    "name": "Sri K. Venkataramana",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Araku Valley",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Araku Central Sachivalayam Grama Panchayat",
    "officeLocation": "Araku Central Sachivalayam Secretariat, Araku",
    "phone": "+91 94909 57252",
    "mobile": "+91 94909 57252",
    "email": "ps-gs-ark-01@ap.gov.in",
    "workIn2026": "Tourist zone civic amenities, waste management, municipal-standard water supply. Serving population of 7,400 across 6 villages."
  },
  {
    "id": "OFF-109",
    "name": "Sri Ch. Prasad",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Araku Valley",
    "department": "District Administration & Revenue",
    "jurisdiction": "Araku Central Sachivalayam Revenue Cluster",
    "officeLocation": "Araku Central Sachivalayam Secretariat, Araku",
    "phone": "+91 94909 57253",
    "mobile": "+91 94909 57253",
    "email": "vro-gs-ark-01@ap.gov.in",
    "workIn2026": "Revenue certifications, Land Transfer Regulation (LTR 1/70) vigilance, commercial lease audits."
  },
  {
    "id": "OFF-110",
    "name": "Sri D. Suresh Babu",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Araku Valley",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Sunkarametta Grama Sachivalayam (Mapped Villages: Sunkarametta, Guntaseema, Tholam...)",
    "officeLocation": "Sunkarametta Grama Sachivalayam Secretariat Building, Sunkarametta",
    "phone": "+91 94909 57261",
    "mobile": "+91 94909 57261",
    "email": "wed-sunkarametta@ap.gov.in",
    "workIn2026": "High school attendance supervision, monitoring mid-day meal quality, tribal student transport aid. Headquarter: Sunkarametta, covering 6 tribal habitations."
  },
  {
    "id": "OFF-111",
    "name": "Sri B. Trinadha Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Araku Valley",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Sunkarametta Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Sunkarametta Grama Sachivalayam Secretariat, Sunkarametta",
    "phone": "+91 94909 57262",
    "mobile": "+91 94909 57262",
    "email": "ps-gs-ark-02@ap.gov.in",
    "workIn2026": "Ghat road hamlet water distribution, streetlight repairs, sanitation drives. Serving population of 3,650 across 6 villages."
  },
  {
    "id": "OFF-112",
    "name": "Sri K. Demudu",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Araku Valley",
    "department": "District Administration & Revenue",
    "jurisdiction": "Sunkarametta Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Sunkarametta Grama Sachivalayam Secretariat, Sunkarametta",
    "phone": "+91 94909 57263",
    "mobile": "+91 94909 57263",
    "email": "vro-gs-ark-02@ap.gov.in",
    "workIn2026": "Agricultural land records, coffee plantation ownership checks, RoFR titles."
  },
  {
    "id": "OFF-113",
    "name": "Smt. M. Geetha",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Araku Valley",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Padmapuram Grama Sachivalayam (Mapped Villages: Padmapuram, Malaguda, Kothavalasa...)",
    "officeLocation": "Padmapuram Grama Sachivalayam Secretariat Building, Padmapuram",
    "phone": "+91 94909 57271",
    "mobile": "+91 94909 57271",
    "email": "wed-padmapuram@ap.gov.in",
    "workIn2026": "Student scholarships verification, monitoring dropouts, biometric attendance synchronization. Headquarter: Padmapuram, covering 6 tribal habitations."
  },
  {
    "id": "OFF-114",
    "name": "Sri V. Mohan Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Araku Valley",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Padmapuram Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Padmapuram Grama Sachivalayam Secretariat, Padmapuram",
    "phone": "+91 94909 57272",
    "mobile": "+91 94909 57272",
    "email": "ps-gs-ark-03@ap.gov.in",
    "workIn2026": "Tourism zone eco-sanitation, garden vicinity civic amenities, drainage. Serving population of 4,150 across 6 villages."
  },
  {
    "id": "OFF-115",
    "name": "Sri J. Nageswara Rao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Araku Valley",
    "department": "District Administration & Revenue",
    "jurisdiction": "Padmapuram Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Padmapuram Grama Sachivalayam Secretariat, Padmapuram",
    "phone": "+91 94909 57273",
    "mobile": "+91 94909 57273",
    "email": "vro-gs-ark-03@ap.gov.in",
    "workIn2026": "Panchayat revenue boundary records, issuing community and domicile certificates."
  },
  {
    "id": "OFF-116",
    "name": "Sri G. Srinivas",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Araku Valley",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Madagada Grama Sachivalayam (Mapped Villages: Madagada, Chittempadu, Golluru...)",
    "officeLocation": "Madagada Grama Sachivalayam Secretariat Building, Madagada",
    "phone": "+91 94909 57281",
    "mobile": "+91 94909 57281",
    "email": "wed-madagada@ap.gov.in",
    "workIn2026": "Welfare scheme disbursement, tribal residential school attendance tracking, Vasathi Deevena. Headquarter: Madagada, covering 6 tribal habitations."
  },
  {
    "id": "OFF-117",
    "name": "Sri S. Appalaraju",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Araku Valley",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Madagada Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Madagada Grama Sachivalayam Secretariat, Madagada",
    "phone": "+91 94909 57282",
    "mobile": "+91 94909 57282",
    "email": "ps-gs-ark-04@ap.gov.in",
    "workIn2026": "Water filter plant upkeep, CC road works, garbage disposal in agency hamlets. Serving population of 3,300 across 6 villages."
  },
  {
    "id": "OFF-118",
    "name": "Sri M. Ramarao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Araku Valley",
    "department": "District Administration & Revenue",
    "jurisdiction": "Madagada Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Madagada Grama Sachivalayam Secretariat, Madagada",
    "phone": "+91 94909 57283",
    "mobile": "+91 94909 57283",
    "email": "vro-gs-ark-04@ap.gov.in",
    "workIn2026": "Survey of podu lands, revenue certifications, land disputes conciliation."
  },
  {
    "id": "OFF-119",
    "name": "Sri B. Rajesh Kumar",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Ananthagiri",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Borra Caves Grama Sachivalayam (Mapped Villages: Borra, Gupteswaram, Katiki Waterfalls...)",
    "officeLocation": "Borra Caves Grama Sachivalayam Secretariat Building, Borra",
    "phone": "+91 94909 57291",
    "mobile": "+91 94909 57291",
    "email": "wed-borracaves@ap.gov.in",
    "workIn2026": "Hostel student attendance monitoring, welfare scholarship clearance, tribal education counseling. Headquarter: Borra, covering 6 tribal habitations."
  },
  {
    "id": "OFF-120",
    "name": "Sri M. Appanna",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Ananthagiri",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Borra Caves Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Borra Caves Grama Sachivalayam Secretariat, Borra",
    "phone": "+91 94909 57292",
    "mobile": "+91 94909 57292",
    "email": "ps-gs-ana-01@ap.gov.in",
    "workIn2026": "Borra tourist zone sanitation, solid waste management, drinking water distribution. Serving population of 3,890 across 6 villages."
  },
  {
    "id": "OFF-121",
    "name": "Sri K. Somulu",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Ananthagiri",
    "department": "District Administration & Revenue",
    "jurisdiction": "Borra Caves Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Borra Caves Grama Sachivalayam Secretariat, Borra",
    "phone": "+91 94909 57293",
    "mobile": "+91 94909 57293",
    "email": "vro-gs-ana-01@ap.gov.in",
    "workIn2026": "Gosthani river basin revenue lands, 1/70 land regulations, RoFR certificates."
  },
  {
    "id": "OFF-122",
    "name": "Sri K. Venkata Ramana",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Ananthagiri",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Ananthagiri Central Sachivalayam (Mapped Villages: Ananthagiri, Gumma, Karriguda...)",
    "officeLocation": "Ananthagiri Central Sachivalayam Secretariat Building, Ananthagiri",
    "phone": "+91 94909 57301",
    "mobile": "+91 94909 57301",
    "email": "wed-ananthagiricentral@ap.gov.in",
    "workIn2026": "Biometric attendance updates for Ananthagiri Govt Junior College, Jagananna Vidya Deevena approvals. Headquarter: Ananthagiri, covering 6 tribal habitations."
  },
  {
    "id": "OFF-123",
    "name": "Sri C. Madhusudhan Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Ananthagiri",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Ananthagiri Central Sachivalayam Grama Panchayat",
    "officeLocation": "Ananthagiri Central Sachivalayam Secretariat, Ananthagiri",
    "phone": "+91 94909 57302",
    "mobile": "+91 94909 57302",
    "email": "ps-gs-ana-02@ap.gov.in",
    "workIn2026": "Grama Panchayat administration, drinking water supply, coffee plantation labor welfare. Serving population of 4,600 across 6 villages."
  },
  {
    "id": "OFF-124",
    "name": "Sri N. Govindarajulu",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Ananthagiri",
    "department": "District Administration & Revenue",
    "jurisdiction": "Ananthagiri Central Sachivalayam Revenue Cluster",
    "officeLocation": "Ananthagiri Central Sachivalayam Secretariat, Ananthagiri",
    "phone": "+91 94909 57303",
    "mobile": "+91 94909 57303",
    "email": "vro-gs-ana-02@ap.gov.in",
    "workIn2026": "Land revenue collection, RoFR rights issuance, caste & income paperwork."
  },
  {
    "id": "OFF-125",
    "name": "Kum. R. Manjula",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Ananthagiri",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Tokuru Grama Sachivalayam (Mapped Villages: Tokuru, Pedabidda, Chinnabidda...)",
    "officeLocation": "Tokuru Grama Sachivalayam Secretariat Building, Tokuru",
    "phone": "+91 94909 57311",
    "mobile": "+91 94909 57311",
    "email": "wed-tokuru@ap.gov.in",
    "workIn2026": "Primary school attendance monitoring, Vasathi Deevena lodgings verification. Headquarter: Tokuru, covering 6 tribal habitations."
  },
  {
    "id": "OFF-126",
    "name": "Sri P. Bangarayya",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Ananthagiri",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Tokuru Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Tokuru Grama Sachivalayam Secretariat, Tokuru",
    "phone": "+91 94909 57312",
    "mobile": "+91 94909 57312",
    "email": "ps-gs-ana-03@ap.gov.in",
    "workIn2026": "Panchayat civic upkeep, solar lighting, rainwater conservation works. Serving population of 2,840 across 6 villages."
  },
  {
    "id": "OFF-127",
    "name": "Sri B. Jagannadham",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Ananthagiri",
    "department": "District Administration & Revenue",
    "jurisdiction": "Tokuru Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Tokuru Grama Sachivalayam Secretariat, Tokuru",
    "phone": "+91 94909 57313",
    "mobile": "+91 94909 57313",
    "email": "vro-gs-ana-03@ap.gov.in",
    "workIn2026": "Agency land boundary verification, protection of tribal ownership rights."
  },
  {
    "id": "OFF-128",
    "name": "Sri Ch. Nageswara Rao",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Dumbriguda",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Dumbriguda Central Sachivalayam (Mapped Villages: Dumbriguda, Chaparai, Sagulu...)",
    "officeLocation": "Dumbriguda Central Sachivalayam Secretariat Building, Dumbriguda",
    "phone": "+91 94909 57321",
    "mobile": "+91 94909 57321",
    "email": "wed-dumbrigudacentral@ap.gov.in",
    "workIn2026": "Hostel admissions verification, biometric attendance reconciliation, Vidya Deevena tracking. Headquarter: Dumbriguda, covering 6 tribal habitations."
  },
  {
    "id": "OFF-129",
    "name": "Sri S. Venkateswarlu",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Dumbriguda",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Dumbriguda Central Sachivalayam Grama Panchayat",
    "officeLocation": "Dumbriguda Central Sachivalayam Secretariat, Dumbriguda",
    "phone": "+91 94909 57322",
    "mobile": "+91 94909 57322",
    "email": "ps-gs-dum-01@ap.gov.in",
    "workIn2026": "Chaparai tourist spot cleanliness, village drinking water, drainage maintenance. Serving population of 5,120 across 6 villages."
  },
  {
    "id": "OFF-130",
    "name": "Sri M. Ramu",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Dumbriguda",
    "department": "District Administration & Revenue",
    "jurisdiction": "Dumbriguda Central Sachivalayam Revenue Cluster",
    "officeLocation": "Dumbriguda Central Sachivalayam Secretariat, Dumbriguda",
    "phone": "+91 94909 57323",
    "mobile": "+91 94909 57323",
    "email": "vro-gs-dum-01@ap.gov.in",
    "workIn2026": "Forest rights documentation, verifying tribal caste credentials for scholarship candidates."
  },
  {
    "id": "OFF-131",
    "name": "Sri T. Appala Swamy",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Dumbriguda",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Kinchumanda Grama Sachivalayam (Mapped Villages: Kinchumanda, Gasaba, Rangasila...)",
    "officeLocation": "Kinchumanda Grama Sachivalayam Secretariat Building, Kinchumanda",
    "phone": "+91 94909 57331",
    "mobile": "+91 94909 57331",
    "email": "wed-kinchumanda@ap.gov.in",
    "workIn2026": "Student welfare grants, hostel biometric verification, mid-day meal quality audit. Headquarter: Kinchumanda, covering 6 tribal habitations."
  },
  {
    "id": "OFF-132",
    "name": "Sri K. Gurunadham",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Dumbriguda",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Kinchumanda Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Kinchumanda Grama Sachivalayam Secretariat, Kinchumanda",
    "phone": "+91 94909 57332",
    "mobile": "+91 94909 57332",
    "email": "ps-gs-dum-02@ap.gov.in",
    "workIn2026": "Civic sanitation, Jal Jeevan Mission pipe connectivity, road repairs. Serving population of 3,410 across 6 villages."
  },
  {
    "id": "OFF-133",
    "name": "Sri P. Trinadha Rao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Dumbriguda",
    "department": "District Administration & Revenue",
    "jurisdiction": "Kinchumanda Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Kinchumanda Grama Sachivalayam Secretariat, Kinchumanda",
    "phone": "+91 94909 57333",
    "mobile": "+91 94909 57333",
    "email": "vro-gs-dum-02@ap.gov.in",
    "workIn2026": "Agency adangal updates, RoFR title deeds distribution, 1/70 compliance."
  },
  {
    "id": "OFF-134",
    "name": "Smt. B. Swarna Latha",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Dumbriguda",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Kilagada Grama Sachivalayam (Mapped Villages: Kilagada, Gondivalasa, Pedapadmapuram...)",
    "officeLocation": "Kilagada Grama Sachivalayam Secretariat Building, Kilagada",
    "phone": "+91 94909 57341",
    "mobile": "+91 94909 57341",
    "email": "wed-kilagada@ap.gov.in",
    "workIn2026": "Monitoring tribal student attendance at Girijan ashram high schools, scholarship approvals. Headquarter: Kilagada, covering 6 tribal habitations."
  },
  {
    "id": "OFF-135",
    "name": "Sri N. Prabhakara Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Dumbriguda",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Kilagada Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Kilagada Grama Sachivalayam Secretariat, Kilagada",
    "phone": "+91 94909 57342",
    "mobile": "+91 94909 57342",
    "email": "ps-gs-dum-03@ap.gov.in",
    "workIn2026": "Water reservoir maintenance, village hygiene, street lighting. Serving population of 2,950 across 6 villages."
  },
  {
    "id": "OFF-136",
    "name": "Sri D. Satyam",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Dumbriguda",
    "department": "District Administration & Revenue",
    "jurisdiction": "Kilagada Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Kilagada Grama Sachivalayam Secretariat, Kilagada",
    "phone": "+91 94909 57343",
    "mobile": "+91 94909 57343",
    "email": "vro-gs-dum-03@ap.gov.in",
    "workIn2026": "Tribal land records verification, issuance of nativity and integrated certificates."
  },
  {
    "id": "OFF-137",
    "name": "Sri M. Venkatesh",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Hukumpeta",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Hukumpeta Central Sachivalayam (Mapped Villages: Hukumpeta, Bakuru Road, Mattam...)",
    "officeLocation": "Hukumpeta Central Sachivalayam Secretariat Building, Hukumpeta",
    "phone": "+91 94909 57351",
    "mobile": "+91 94909 57351",
    "email": "wed-hukumpetacentral@ap.gov.in",
    "workIn2026": "Hukumpeta Junior College & Ashram school attendance management, scholarship paperwork. Headquarter: Hukumpeta, covering 6 tribal habitations."
  },
  {
    "id": "OFF-138",
    "name": "Sri P. Ramachandra Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Hukumpeta",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Hukumpeta Central Sachivalayam Grama Panchayat",
    "officeLocation": "Hukumpeta Central Sachivalayam Secretariat, Hukumpeta",
    "phone": "+91 94909 57352",
    "mobile": "+91 94909 57352",
    "email": "ps-gs-huk-01@ap.gov.in",
    "workIn2026": "Mandal HQ Gram Panchayat governance, drinking water management, sanitation. Serving population of 4,850 across 6 villages."
  },
  {
    "id": "OFF-139",
    "name": "Sri S. Demudu",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Hukumpeta",
    "department": "District Administration & Revenue",
    "jurisdiction": "Hukumpeta Central Sachivalayam Revenue Cluster",
    "officeLocation": "Hukumpeta Central Sachivalayam Secretariat, Hukumpeta",
    "phone": "+91 94909 57353",
    "mobile": "+91 94909 57353",
    "email": "vro-gs-huk-01@ap.gov.in",
    "workIn2026": "Panchayat land surveys, tribal occupancy rights, issuing legal heir certificates."
  },
  {
    "id": "OFF-140",
    "name": "Sri D. Kameswara Rao",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Hukumpeta",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Bakuru Grama Sachivalayam (Mapped Villages: Bakuru, Thadigiri, Gunjiguda...)",
    "officeLocation": "Bakuru Grama Sachivalayam Secretariat Building, Bakuru",
    "phone": "+91 94909 57361",
    "mobile": "+91 94909 57361",
    "email": "wed-bakuru@ap.gov.in",
    "workIn2026": "Daily biometric attendance audit, Vasathi Deevena lodging confirmation, student retention. Headquarter: Bakuru, covering 6 tribal habitations."
  },
  {
    "id": "OFF-141",
    "name": "Sri G. Suri Babu",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Hukumpeta",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Bakuru Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Bakuru Grama Sachivalayam Secretariat, Bakuru",
    "phone": "+91 94909 57362",
    "mobile": "+91 94909 57362",
    "email": "ps-gs-huk-02@ap.gov.in",
    "workIn2026": "Drinking water borewell repairs, village drain cleaning, sanitation oversight. Serving population of 3,250 across 6 villages."
  },
  {
    "id": "OFF-142",
    "name": "Sri K. Apparao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Hukumpeta",
    "department": "District Administration & Revenue",
    "jurisdiction": "Bakuru Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Bakuru Grama Sachivalayam Secretariat, Bakuru",
    "phone": "+91 94909 57363",
    "mobile": "+91 94909 57363",
    "email": "vro-gs-huk-02@ap.gov.in",
    "workIn2026": "Forest land mapping, verification of resident tribal certificates."
  },
  {
    "id": "OFF-143",
    "name": "Kum. G. Hemalatha",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Hukumpeta",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Mattam Grama Sachivalayam (Mapped Villages: Mattam, Teerthalu, Chinnaguda...)",
    "officeLocation": "Mattam Grama Sachivalayam Secretariat Building, Mattam",
    "phone": "+91 94909 57371",
    "mobile": "+91 94909 57371",
    "email": "wed-mattam@ap.gov.in",
    "workIn2026": "Ashram school attendance monitoring, distribution of school supplies and uniforms. Headquarter: Mattam, covering 6 tribal habitations."
  },
  {
    "id": "OFF-144",
    "name": "Sri R. Simhachalam",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Hukumpeta",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Mattam Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Mattam Grama Sachivalayam Secretariat, Mattam",
    "phone": "+91 94909 57372",
    "mobile": "+91 94909 57372",
    "email": "ps-gs-huk-03@ap.gov.in",
    "workIn2026": "Panchayat development schemes, rural employment guarantee works. Serving population of 2,780 across 6 villages."
  },
  {
    "id": "OFF-145",
    "name": "Sri Ch. Malleswara Rao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Hukumpeta",
    "department": "District Administration & Revenue",
    "jurisdiction": "Mattam Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Mattam Grama Sachivalayam Secretariat, Mattam",
    "phone": "+91 94909 57373",
    "mobile": "+91 94909 57373",
    "email": "vro-gs-huk-03@ap.gov.in",
    "workIn2026": "Adangal revenue entries, RoFR patta boundary resolution."
  },
  {
    "id": "OFF-146",
    "name": "Sri V. Mohan Babu",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Pedabayalu",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Pedabayalu Central Sachivalayam (Mapped Villages: Pedabayalu, Gomangi Road, Jangaridi...)",
    "officeLocation": "Pedabayalu Central Sachivalayam Secretariat Building, Pedabayalu",
    "phone": "+91 94909 57381",
    "mobile": "+91 94909 57381",
    "email": "wed-pedabayalucentral@ap.gov.in",
    "workIn2026": "Biometric attendance updates for tribal schools, Jagananna Vidya Deevena tracking. Headquarter: Pedabayalu, covering 6 tribal habitations."
  },
  {
    "id": "OFF-147",
    "name": "Sri S. Demudu",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Pedabayalu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Pedabayalu Central Sachivalayam Grama Panchayat",
    "officeLocation": "Pedabayalu Central Sachivalayam Secretariat, Pedabayalu",
    "phone": "+91 94909 57382",
    "mobile": "+91 94909 57382",
    "email": "ps-gs-ped-01@ap.gov.in",
    "workIn2026": "Panchayat water pipelines, sanitation drives, village infrastructure. Serving population of 4,620 across 6 villages."
  },
  {
    "id": "OFF-148",
    "name": "Sri K. Somasekhar",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Pedabayalu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Pedabayalu Central Sachivalayam Revenue Cluster",
    "officeLocation": "Pedabayalu Central Sachivalayam Secretariat, Pedabayalu",
    "phone": "+91 94909 57383",
    "mobile": "+91 94909 57383",
    "email": "vro-gs-ped-01@ap.gov.in",
    "workIn2026": "1/70 land protection, RoFR community forest rights, issuing certificates."
  },
  {
    "id": "OFF-149",
    "name": "Sri P. Sriramulu",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Pedabayalu",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Gomangi Grama Sachivalayam (Mapped Villages: Gomangi, Boddaputtu, Lingeti...)",
    "officeLocation": "Gomangi Grama Sachivalayam Secretariat Building, Gomangi",
    "phone": "+91 94909 57391",
    "mobile": "+91 94909 57391",
    "email": "wed-gomangi@ap.gov.in",
    "workIn2026": "Tribal student attendance verification, hostel admission assistance, welfare grants. Headquarter: Gomangi, covering 6 tribal habitations."
  },
  {
    "id": "OFF-150",
    "name": "Sri G. Nagesh",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Pedabayalu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Gomangi Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Gomangi Grama Sachivalayam Secretariat, Gomangi",
    "phone": "+91 94909 57392",
    "mobile": "+91 94909 57392",
    "email": "ps-gs-ped-02@ap.gov.in",
    "workIn2026": "Village sanitation, gravity flow water scheme repairs, NREGS payments. Serving population of 3,110 across 6 villages."
  },
  {
    "id": "OFF-151",
    "name": "Sri T. Appanna",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Pedabayalu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Gomangi Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Gomangi Grama Sachivalayam Secretariat, Gomangi",
    "phone": "+91 94909 57393",
    "mobile": "+91 94909 57393",
    "email": "vro-gs-ped-02@ap.gov.in",
    "workIn2026": "Land revenue surveys, verifying resident tribal records for admissions."
  },
  {
    "id": "OFF-152",
    "name": "Sri K. Lakshman Rao",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Pedabayalu",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Aradakota Grama Sachivalayam (Mapped Villages: Aradakota, Bheemaram, Korrapalli...)",
    "officeLocation": "Aradakota Grama Sachivalayam Secretariat Building, Aradakota",
    "phone": "+91 94909 57401",
    "mobile": "+91 94909 57401",
    "email": "wed-aradakota@ap.gov.in",
    "workIn2026": "Monitoring student attendance in remote settlements, Vasathi Deevena lodging confirmation. Headquarter: Aradakota, covering 6 tribal habitations."
  },
  {
    "id": "OFF-153",
    "name": "Sri M. Jagannadha Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Pedabayalu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Aradakota Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Aradakota Grama Sachivalayam Secretariat, Aradakota",
    "phone": "+91 94909 57402",
    "mobile": "+91 94909 57402",
    "email": "ps-gs-ped-03@ap.gov.in",
    "workIn2026": "Panchayat civic amenities, community hall maintenance, solar lighting. Serving population of 2,890 across 6 villages."
  },
  {
    "id": "OFF-154",
    "name": "Sri B. Sanyasirao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Pedabayalu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Aradakota Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Aradakota Grama Sachivalayam Secretariat, Aradakota",
    "phone": "+91 94909 57403",
    "mobile": "+91 94909 57403",
    "email": "vro-gs-ped-03@ap.gov.in",
    "workIn2026": "RoFR individual pattas, revenue record verification."
  },
  {
    "id": "OFF-155",
    "name": "Sri S. Dharma Rao",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Munchingiputtu",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Munchingiputtu Central Sachivalayam (Mapped Villages: Munchingiputtu, Jolaput Road, Sujanakota Junction...)",
    "officeLocation": "Munchingiputtu Central Sachivalayam Secretariat Building, Munchingiputtu",
    "phone": "+91 94909 57411",
    "mobile": "+91 94909 57411",
    "email": "wed-munchingiputtucentral@ap.gov.in",
    "workIn2026": "Border agency student attendance verification, inter-state tribal student verification, welfare aid. Headquarter: Munchingiputtu, covering 6 tribal habitations."
  },
  {
    "id": "OFF-156",
    "name": "Sri K. Apparao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Munchingiputtu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Munchingiputtu Central Sachivalayam Grama Panchayat",
    "officeLocation": "Munchingiputtu Central Sachivalayam Secretariat, Munchingiputtu",
    "phone": "+91 94909 57412",
    "mobile": "+91 94909 57412",
    "email": "ps-gs-mun-01@ap.gov.in",
    "workIn2026": "Mandal HQ civic works, solid waste management, drinking water supply. Serving population of 5,350 across 6 villages."
  },
  {
    "id": "OFF-157",
    "name": "Sri M. Somulu",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Munchingiputtu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Munchingiputtu Central Sachivalayam Revenue Cluster",
    "officeLocation": "Munchingiputtu Central Sachivalayam Secretariat, Munchingiputtu",
    "phone": "+91 94909 57413",
    "mobile": "+91 94909 57413",
    "email": "vro-gs-mun-01@ap.gov.in",
    "workIn2026": "Border area land records, 1/70 land alienation enforcement, RoFR documentation."
  },
  {
    "id": "OFF-158",
    "name": "Sri T. Satyanarayana",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Munchingiputtu",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Jolaput Grama Sachivalayam (Mapped Villages: Jolaput, Machkund Colony, Mattaguda...)",
    "officeLocation": "Jolaput Grama Sachivalayam Secretariat Building, Jolaput",
    "phone": "+91 94909 57421",
    "mobile": "+91 94909 57421",
    "email": "wed-jolaput@ap.gov.in",
    "workIn2026": "Hydro project colony student attendance, Jagananna Vidya Deevena tracking, hostel biometrics. Headquarter: Jolaput, covering 6 tribal habitations."
  },
  {
    "id": "OFF-159",
    "name": "Sri P. Govinda Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Munchingiputtu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Jolaput Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Jolaput Grama Sachivalayam Secretariat, Jolaput",
    "phone": "+91 94909 57422",
    "mobile": "+91 94909 57422",
    "email": "ps-gs-mun-02@ap.gov.in",
    "workIn2026": "Hydro dam colony civic amenities, water pipeline maintenance, lighting. Serving population of 3,820 across 6 villages."
  },
  {
    "id": "OFF-160",
    "name": "Sri B. Venkanna",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Munchingiputtu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Jolaput Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Jolaput Grama Sachivalayam Secretariat, Jolaput",
    "phone": "+91 94909 57423",
    "mobile": "+91 94909 57423",
    "email": "vro-gs-mun-02@ap.gov.in",
    "workIn2026": "Dam submergence land rehabilitation records, issuing certificates."
  },
  {
    "id": "OFF-161",
    "name": "Sri M. Ramu",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Munchingiputtu",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Sujanakota Grama Sachivalayam (Mapped Villages: Sujanakota, Bompodu, Bodaputtu...)",
    "officeLocation": "Sujanakota Grama Sachivalayam Secretariat Building, Sujanakota",
    "phone": "+91 94909 57431",
    "mobile": "+91 94909 57431",
    "email": "wed-sujanakota@ap.gov.in",
    "workIn2026": "Tracking student enrollment in tribal hamlets, mid-day meal verification. Headquarter: Sujanakota, covering 6 tribal habitations."
  },
  {
    "id": "OFF-162",
    "name": "Sri S. Kameswara Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Munchingiputtu",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Sujanakota Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Sujanakota Grama Sachivalayam Secretariat, Sujanakota",
    "phone": "+91 94909 57432",
    "mobile": "+91 94909 57432",
    "email": "ps-gs-mun-03@ap.gov.in",
    "workIn2026": "Panchayat administration, borewell maintenance, rural track clearance. Serving population of 2,740 across 6 villages."
  },
  {
    "id": "OFF-163",
    "name": "Sri D. Trinadha",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Munchingiputtu",
    "department": "District Administration & Revenue",
    "jurisdiction": "Sujanakota Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Sujanakota Grama Sachivalayam Secretariat, Sujanakota",
    "phone": "+91 94909 57433",
    "mobile": "+91 94909 57433",
    "email": "vro-gs-mun-03@ap.gov.in",
    "workIn2026": "Forest rights documentation, verifying tribal caste status."
  },
  {
    "id": "OFF-164",
    "name": "Sri V. Jagannadha Rao",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "G. Madugula",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "G. Madugula Central Sachivalayam (Mapped Villages: G. Madugula, Solabham, Nurmati Border...)",
    "officeLocation": "G. Madugula Central Sachivalayam Secretariat Building, G. Madugula",
    "phone": "+91 94909 57441",
    "mobile": "+91 94909 57441",
    "email": "wed-gmadugulacentral@ap.gov.in",
    "workIn2026": "Ashram school attendance monitoring, Vidya Deevena tracking, student hostel admissions. Headquarter: G. Madugula, covering 6 tribal habitations."
  },
  {
    "id": "OFF-165",
    "name": "Sri K. Trinadha Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "G. Madugula",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "G. Madugula Central Sachivalayam Grama Panchayat",
    "officeLocation": "G. Madugula Central Sachivalayam Secretariat, G. Madugula",
    "phone": "+91 94909 57442",
    "mobile": "+91 94909 57442",
    "email": "ps-gs-gmd-01@ap.gov.in",
    "workIn2026": "Mandal HQ civic services, water storage tanks, street cleanliness, NREGS. Serving population of 5,450 across 6 villages."
  },
  {
    "id": "OFF-166",
    "name": "Sri P. Sanyasirao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "G. Madugula",
    "department": "District Administration & Revenue",
    "jurisdiction": "G. Madugula Central Sachivalayam Revenue Cluster",
    "officeLocation": "G. Madugula Central Sachivalayam Secretariat, G. Madugula",
    "phone": "+91 94909 57443",
    "mobile": "+91 94909 57443",
    "email": "vro-gs-gmd-01@ap.gov.in",
    "workIn2026": "Revenue records, 1/70 land act vigilance, tribal ownership patta mutations."
  },
  {
    "id": "OFF-167",
    "name": "Sri Ch. Suresh Kumar",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "G. Madugula",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Nurmati (Vanjangi Hills) Sachivalayam (Mapped Villages: Nurmati, Vanjangi, Kodingipadu...)",
    "officeLocation": "Nurmati (Vanjangi Hills) Sachivalayam Secretariat Building, Nurmati",
    "phone": "+91 94909 57451",
    "mobile": "+91 94909 57451",
    "email": "wed-nurmati@ap.gov.in",
    "workIn2026": "High-altitude student attendance supervision, Vasathi Deevena lodging confirmation. Headquarter: Nurmati, covering 6 tribal habitations."
  },
  {
    "id": "OFF-168",
    "name": "Sri G. Venkata Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "G. Madugula",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Nurmati (Vanjangi Hills) Sachivalayam Grama Panchayat",
    "officeLocation": "Nurmati (Vanjangi Hills) Sachivalayam Secretariat, Nurmati",
    "phone": "+91 94909 57452",
    "mobile": "+91 94909 57452",
    "email": "ps-gs-gmd-02@ap.gov.in",
    "workIn2026": "Vanjangi cloud hills tourist civic cleanliness, drinking water distribution. Serving population of 3,520 across 6 villages."
  },
  {
    "id": "OFF-169",
    "name": "Sri M. Appala Naidu",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "G. Madugula",
    "department": "District Administration & Revenue",
    "jurisdiction": "Nurmati (Vanjangi Hills) Sachivalayam Revenue Cluster",
    "officeLocation": "Nurmati (Vanjangi Hills) Sachivalayam Secretariat, Nurmati",
    "phone": "+91 94909 57453",
    "mobile": "+91 94909 57453",
    "email": "vro-gs-gmd-02@ap.gov.in",
    "workIn2026": "Horticulture land mapping, coffee plantation land verification, RoFR titles."
  },
  {
    "id": "OFF-170",
    "name": "Sri T. Prasad",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "G. Madugula",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Solabham Grama Sachivalayam (Mapped Villages: Solabham, Singarbha, Boddagondi...)",
    "officeLocation": "Solabham Grama Sachivalayam Secretariat Building, Solabham",
    "phone": "+91 94909 57461",
    "mobile": "+91 94909 57461",
    "email": "wed-solabham@ap.gov.in",
    "workIn2026": "Tribal education schemes, checking mid-day meal quality, student attendance logs. Headquarter: Solabham, covering 6 tribal habitations."
  },
  {
    "id": "OFF-171",
    "name": "Sri D. Satyanarayana",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "G. Madugula",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Solabham Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Solabham Grama Sachivalayam Secretariat, Solabham",
    "phone": "+91 94909 57462",
    "mobile": "+91 94909 57462",
    "email": "ps-gs-gmd-03@ap.gov.in",
    "workIn2026": "Panchayat governance, borewell operations, road repairs under tribal sub-plan. Serving population of 2,680 across 6 villages."
  },
  {
    "id": "OFF-172",
    "name": "Sri S. Ramarao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "G. Madugula",
    "department": "District Administration & Revenue",
    "jurisdiction": "Solabham Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Solabham Grama Sachivalayam Secretariat, Solabham",
    "phone": "+91 94909 57463",
    "mobile": "+91 94909 57463",
    "email": "vro-gs-gmd-03@ap.gov.in",
    "workIn2026": "Land title records, resolving podu land disputes."
  },
  {
    "id": "OFF-173",
    "name": "Sri K. Venkata Subba Rao",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Chintapalli",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Chintapalli Central Sachivalayam (Mapped Villages: Chintapalli, Agricultural Research Station, Balapam...)",
    "officeLocation": "Chintapalli Central Sachivalayam Secretariat Building, Chintapalli",
    "phone": "+91 94909 57471",
    "mobile": "+91 94909 57471",
    "email": "wed-chintapallicentral@ap.gov.in",
    "workIn2026": "Supervision of biometric attendance in Chintapalli degree & polytechnic colleges, Jagananna Vidya Deevena. Headquarter: Chintapalli, covering 6 tribal habitations."
  },
  {
    "id": "OFF-174",
    "name": "Sri M. Sambasiva Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Chintapalli",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Chintapalli Central Sachivalayam Grama Panchayat",
    "officeLocation": "Chintapalli Central Sachivalayam Secretariat, Chintapalli",
    "phone": "+91 94909 57472",
    "mobile": "+91 94909 57472",
    "email": "ps-gs-chnt-01@ap.gov.in",
    "workIn2026": "Mandal HQ civic administration, water filtration plants, sanitation oversight. Serving population of 6,400 across 6 villages."
  },
  {
    "id": "OFF-175",
    "name": "Sri S. Sanyasi Rao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Chintapalli",
    "department": "District Administration & Revenue",
    "jurisdiction": "Chintapalli Central Sachivalayam Revenue Cluster",
    "officeLocation": "Chintapalli Central Sachivalayam Secretariat, Chintapalli",
    "phone": "+91 94909 57473",
    "mobile": "+91 94909 57473",
    "email": "vro-gs-chnt-01@ap.gov.in",
    "workIn2026": "1/70 land act protection, revenue adangal records, issuing caste/community certificates."
  },
  {
    "id": "OFF-176",
    "name": "Sri B. Anand Kumar",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Chintapalli",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Lambasingi (Kashmir of AP) Sachivalayam (Mapped Villages: Lambasingi (Cheruvula Venam), Bodakondamma, Appannapalem...)",
    "officeLocation": "Lambasingi (Kashmir of AP) Sachivalayam Secretariat Building, Lambasingi",
    "phone": "+91 94909 57481",
    "mobile": "+91 94909 57481",
    "email": "wed-lambasingi@ap.gov.in",
    "workIn2026": "Sub-zero climate student welfare, attendance monitoring at Lambasingi High School, winter clothing grants. Headquarter: Lambasingi, covering 6 tribal habitations."
  },
  {
    "id": "OFF-177",
    "name": "Sri P. Kondalarao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Chintapalli",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Lambasingi (Kashmir of AP) Sachivalayam Grama Panchayat",
    "officeLocation": "Lambasingi (Kashmir of AP) Sachivalayam Secretariat, Lambasingi",
    "phone": "+91 94909 57482",
    "mobile": "+91 94909 57482",
    "email": "ps-gs-chnt-02@ap.gov.in",
    "workIn2026": "Eco-tourism hub civic amenities, night lighting, waste disposal, continuous water supply. Serving population of 4,200 across 6 villages."
  },
  {
    "id": "OFF-178",
    "name": "Sri G. Appalaraju",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Chintapalli",
    "department": "District Administration & Revenue",
    "jurisdiction": "Lambasingi (Kashmir of AP) Sachivalayam Revenue Cluster",
    "officeLocation": "Lambasingi (Kashmir of AP) Sachivalayam Secretariat, Lambasingi",
    "phone": "+91 94909 57483",
    "mobile": "+91 94909 57483",
    "email": "vro-gs-chnt-02@ap.gov.in",
    "workIn2026": "Commercial resort land survey, checking 1/70 land restrictions, RoFR forest pattas."
  },
  {
    "id": "OFF-179",
    "name": "Sri G. Mahesh",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Chintapalli",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Tajangi Grama Sachivalayam (Mapped Villages: Tajangi, Sanyasamma Palem, Korukonda...)",
    "officeLocation": "Tajangi Grama Sachivalayam Secretariat Building, Tajangi",
    "phone": "+91 94909 57491",
    "mobile": "+91 94909 57491",
    "email": "wed-tajangi@ap.gov.in",
    "workIn2026": "Reservoir catchment student attendance, scholarship tracking, mid-day meal verification. Headquarter: Tajangi, covering 6 tribal habitations."
  },
  {
    "id": "OFF-180",
    "name": "Sri K. Somulu",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Chintapalli",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Tajangi Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Tajangi Grama Sachivalayam Secretariat, Tajangi",
    "phone": "+91 94909 57492",
    "mobile": "+91 94909 57492",
    "email": "ps-gs-chnt-03@ap.gov.in",
    "workIn2026": "Tajangi reservoir eco-zone sanitation, drinking water lines, solar street lights. Serving population of 3,100 across 6 villages."
  },
  {
    "id": "OFF-181",
    "name": "Sri Ch. Venkataramana",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Chintapalli",
    "department": "District Administration & Revenue",
    "jurisdiction": "Tajangi Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Tajangi Grama Sachivalayam Secretariat, Tajangi",
    "phone": "+91 94909 57493",
    "mobile": "+91 94909 57493",
    "email": "vro-gs-chnt-03@ap.gov.in",
    "workIn2026": "Catchment revenue land records, RoFR rights, issuing resident certificates."
  },
  {
    "id": "OFF-182",
    "name": "Sri P. Satyanarayana",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Chintapalli",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Lothugedda Grama Sachivalayam (Mapped Villages: Lothugedda, Komaravolu, Regallu...)",
    "officeLocation": "Lothugedda Grama Sachivalayam Secretariat Building, Lothugedda",
    "phone": "+91 94909 57501",
    "mobile": "+91 94909 57501",
    "email": "wed-lothugedda@ap.gov.in",
    "workIn2026": "Hostel student biometric audit, verifying Vasathi Deevena claims, school retention campaigns. Headquarter: Lothugedda, covering 6 tribal habitations."
  },
  {
    "id": "OFF-183",
    "name": "Sri S. Simhachalam",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Chintapalli",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Lothugedda Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Lothugedda Grama Sachivalayam Secretariat, Lothugedda",
    "phone": "+91 94909 57502",
    "mobile": "+91 94909 57502",
    "email": "ps-gs-chnt-04@ap.gov.in",
    "workIn2026": "Panchayat civic maintenance, water pipelines, sanitation drives. Serving population of 3,350 across 6 villages."
  },
  {
    "id": "OFF-184",
    "name": "Sri D. Jagannadham",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Chintapalli",
    "department": "District Administration & Revenue",
    "jurisdiction": "Lothugedda Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Lothugedda Grama Sachivalayam Secretariat, Lothugedda",
    "phone": "+91 94909 57503",
    "mobile": "+91 94909 57503",
    "email": "vro-gs-chnt-04@ap.gov.in",
    "workIn2026": "Forest land survey, revenue adangals, issuing community certificates."
  },
  {
    "id": "OFF-185",
    "name": "Sri M. Surya Prakash",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "G.K. Veedhi",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "G.K. Veedhi Central Sachivalayam (Mapped Villages: G.K. Veedhi, Sapparla Road, Darakonda Border...)",
    "officeLocation": "G.K. Veedhi Central Sachivalayam Secretariat Building, G.K. Veedhi",
    "phone": "+91 94909 57511",
    "mobile": "+91 94909 57511",
    "email": "wed-gkveedhicentral@ap.gov.in",
    "workIn2026": "Monitoring biometric attendance in G.K. Veedhi Govt Junior College and ashram hostels, Vidya Deevena tracking. Headquarter: G.K. Veedhi, covering 6 tribal habitations."
  },
  {
    "id": "OFF-186",
    "name": "Sri P. Nageswara Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "G.K. Veedhi",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "G.K. Veedhi Central Sachivalayam Grama Panchayat",
    "officeLocation": "G.K. Veedhi Central Sachivalayam Secretariat, G.K. Veedhi",
    "phone": "+91 94909 57512",
    "mobile": "+91 94909 57512",
    "email": "ps-gs-gkv-01@ap.gov.in",
    "workIn2026": "Mandal HQ civic administration, water filtration, drainage works, NREGS. Serving population of 5,200 across 6 villages."
  },
  {
    "id": "OFF-187",
    "name": "Sri K. Appala Naidu",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "G.K. Veedhi",
    "department": "District Administration & Revenue",
    "jurisdiction": "G.K. Veedhi Central Sachivalayam Revenue Cluster",
    "officeLocation": "G.K. Veedhi Central Sachivalayam Secretariat, G.K. Veedhi",
    "phone": "+91 94909 57513",
    "mobile": "+91 94909 57513",
    "email": "vro-gs-gkv-01@ap.gov.in",
    "workIn2026": "1/70 land regulations enforcement, RoFR tribal pattas, revenue certifications."
  },
  {
    "id": "OFF-188",
    "name": "Sri B. Venkatesh",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "G.K. Veedhi",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Darakonda Grama Sachivalayam (Mapped Villages: Darakonda, Pedavalasa, Kothaguda...)",
    "officeLocation": "Darakonda Grama Sachivalayam Secretariat Building, Darakonda",
    "phone": "+91 94909 57521",
    "mobile": "+91 94909 57521",
    "email": "wed-darakonda@ap.gov.in",
    "workIn2026": "Tribal education schemes, checking mid-day meal quality, student attendance audits. Headquarter: Darakonda, covering 6 tribal habitations."
  },
  {
    "id": "OFF-189",
    "name": "Sri G. Suri Babu",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "G.K. Veedhi",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Darakonda Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Darakonda Grama Sachivalayam Secretariat, Darakonda",
    "phone": "+91 94909 57522",
    "mobile": "+91 94909 57522",
    "email": "ps-gs-gkv-02@ap.gov.in",
    "workIn2026": "Gravity water supply, village solar electrification, road repairs. Serving population of 3,480 across 6 villages."
  },
  {
    "id": "OFF-190",
    "name": "Sri M. Demudu",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "G.K. Veedhi",
    "department": "District Administration & Revenue",
    "jurisdiction": "Darakonda Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Darakonda Grama Sachivalayam Secretariat, Darakonda",
    "phone": "+91 94909 57523",
    "mobile": "+91 94909 57523",
    "email": "vro-gs-gkv-02@ap.gov.in",
    "workIn2026": "Bauxite zone land rights protection, verifying tribal land occupancy."
  },
  {
    "id": "OFF-191",
    "name": "Sri Ch. Ramakrishna",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "G.K. Veedhi",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Sileru Hydro-Colony Sachivalayam (Mapped Villages: Sileru Hydro Colony, Mottuguda, Guntavada...)",
    "officeLocation": "Sileru Hydro-Colony Sachivalayam Secretariat Building, Sileru",
    "phone": "+91 94909 57531",
    "mobile": "+91 94909 57531",
    "email": "wed-sileru@ap.gov.in",
    "workIn2026": "Power project area student attendance tracking, technical training enrollment, scholarship validation. Headquarter: Sileru, covering 6 tribal habitations."
  },
  {
    "id": "OFF-192",
    "name": "Sri S. Govinda Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "G.K. Veedhi",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Sileru Hydro-Colony Sachivalayam Grama Panchayat",
    "officeLocation": "Sileru Hydro-Colony Sachivalayam Secretariat, Sileru",
    "phone": "+91 94909 57532",
    "mobile": "+91 94909 57532",
    "email": "ps-gs-gkv-03@ap.gov.in",
    "workIn2026": "Sileru river basin sanitation, water filtration, industrial zone civic hygiene. Serving population of 4,600 across 6 villages."
  },
  {
    "id": "OFF-193",
    "name": "Sri T. Sanyasirao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "G.K. Veedhi",
    "department": "District Administration & Revenue",
    "jurisdiction": "Sileru Hydro-Colony Sachivalayam Revenue Cluster",
    "officeLocation": "Sileru Hydro-Colony Sachivalayam Secretariat, Sileru",
    "phone": "+91 94909 57533",
    "mobile": "+91 94909 57533",
    "email": "vro-gs-gkv-03@ap.gov.in",
    "workIn2026": "Inter-state border revenue records, land mutations, issuing certificates."
  },
  {
    "id": "OFF-194",
    "name": "Sri P. Lakshmana Murthy",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "G.K. Veedhi",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Sapparla Grama Sachivalayam (Mapped Villages: Sapparla, Malavaram, Yerrabommala...)",
    "officeLocation": "Sapparla Grama Sachivalayam Secretariat Building, Sapparla",
    "phone": "+91 94909 57541",
    "mobile": "+91 94909 57541",
    "email": "wed-sapparla@ap.gov.in",
    "workIn2026": "Ashram school attendance monitoring, distribution of study kits, Vasathi Deevena. Headquarter: Sapparla, covering 6 tribal habitations."
  },
  {
    "id": "OFF-195",
    "name": "Sri K. Trinadha",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "G.K. Veedhi",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Sapparla Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Sapparla Grama Sachivalayam Secretariat, Sapparla",
    "phone": "+91 94909 57542",
    "mobile": "+91 94909 57542",
    "email": "ps-gs-gkv-04@ap.gov.in",
    "workIn2026": "Panchayat development, drinking water tap connections, rural sanitation. Serving population of 2,920 across 6 villages."
  },
  {
    "id": "OFF-196",
    "name": "Sri S. Apparao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "G.K. Veedhi",
    "department": "District Administration & Revenue",
    "jurisdiction": "Sapparla Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Sapparla Grama Sachivalayam Secretariat, Sapparla",
    "phone": "+91 94909 57543",
    "mobile": "+91 94909 57543",
    "email": "vro-gs-gkv-04@ap.gov.in",
    "workIn2026": "RoFR title deeds demarcation, protection of tribal farmland."
  },
  {
    "id": "OFF-197",
    "name": "Sri D. Someswara Rao",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Koyyuru",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Koyyuru Central Sachivalayam (Mapped Villages: Koyyuru, Mampa Junction, Rajendrapalem Road...)",
    "officeLocation": "Koyyuru Central Sachivalayam Secretariat Building, Koyyuru",
    "phone": "+91 94909 57551",
    "mobile": "+91 94909 57551",
    "email": "wed-koyyurucentral@ap.gov.in",
    "workIn2026": "Biometric attendance updates for Koyyuru Govt Junior College, Jagananna Vidya Deevena tracking. Headquarter: Koyyuru, covering 6 tribal habitations."
  },
  {
    "id": "OFF-198",
    "name": "Sri M. Appalaraju",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Koyyuru",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Koyyuru Central Sachivalayam Grama Panchayat",
    "officeLocation": "Koyyuru Central Sachivalayam Secretariat, Koyyuru",
    "phone": "+91 94909 57552",
    "mobile": "+91 94909 57552",
    "email": "ps-gs-koy-01@ap.gov.in",
    "workIn2026": "Mandal HQ civic administration, street drainage, public water supply. Serving population of 5,800 across 6 villages."
  },
  {
    "id": "OFF-199",
    "name": "Sri K. Sanyasirao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Koyyuru",
    "department": "District Administration & Revenue",
    "jurisdiction": "Koyyuru Central Sachivalayam Revenue Cluster",
    "officeLocation": "Koyyuru Central Sachivalayam Secretariat, Koyyuru",
    "phone": "+91 94909 57553",
    "mobile": "+91 94909 57553",
    "email": "vro-gs-koy-01@ap.gov.in",
    "workIn2026": "1/70 land act enforcement, checking non-tribal encroachments, RoFR titles."
  },
  {
    "id": "OFF-200",
    "name": "Sri G. Rambabu",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Koyyuru",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Downuru Grama Sachivalayam (Mapped Villages: Downuru, Kakarapadu, Chittempadu...)",
    "officeLocation": "Downuru Grama Sachivalayam Secretariat Building, Downuru",
    "phone": "+91 94909 57561",
    "mobile": "+91 94909 57561",
    "email": "wed-downuru@ap.gov.in",
    "workIn2026": "Welfare scheme disbursement, tribal residential school attendance tracking, Vasathi Deevena. Headquarter: Downuru, covering 6 tribal habitations."
  },
  {
    "id": "OFF-201",
    "name": "Sri P. Venkatesh",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Koyyuru",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Downuru Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Downuru Grama Sachivalayam Secretariat, Downuru",
    "phone": "+91 94909 57562",
    "mobile": "+91 94909 57562",
    "email": "ps-gs-koy-02@ap.gov.in",
    "workIn2026": "Drinking water borewell repairs, village drain cleaning, sanitation oversight. Serving population of 3,600 across 6 villages."
  },
  {
    "id": "OFF-202",
    "name": "Sri B. Jagannadha Rao",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Koyyuru",
    "department": "District Administration & Revenue",
    "jurisdiction": "Downuru Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Downuru Grama Sachivalayam Secretariat, Downuru",
    "phone": "+91 94909 57563",
    "mobile": "+91 94909 57563",
    "email": "vro-gs-koy-02@ap.gov.in",
    "workIn2026": "Plains-agency border land surveys, verifying resident tribal certificates."
  },
  {
    "id": "OFF-203",
    "name": "Sri S. Satyanarayana",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Koyyuru",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Mampa Grama Sachivalayam (Mapped Villages: Mampa, Revallu, Kinigarthi...)",
    "officeLocation": "Mampa Grama Sachivalayam Secretariat Building, Mampa",
    "phone": "+91 94909 57571",
    "mobile": "+91 94909 57571",
    "email": "wed-mampa@ap.gov.in",
    "workIn2026": "Daily biometric attendance audit, Vasathi Deevena lodging confirmation, school dropouts prevention. Headquarter: Mampa, covering 6 tribal habitations."
  },
  {
    "id": "OFF-204",
    "name": "Sri Ch. Apparao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Koyyuru",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Mampa Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Mampa Grama Sachivalayam Secretariat, Mampa",
    "phone": "+91 94909 57572",
    "mobile": "+91 94909 57572",
    "email": "ps-gs-koy-03@ap.gov.in",
    "workIn2026": "Panchayat water pipelines, sanitation drives, village infrastructure. Serving population of 3,150 across 6 villages."
  },
  {
    "id": "OFF-205",
    "name": "Sri M. Ramakrishna",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Koyyuru",
    "department": "District Administration & Revenue",
    "jurisdiction": "Mampa Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Mampa Grama Sachivalayam Secretariat, Mampa",
    "phone": "+91 94909 57573",
    "mobile": "+91 94909 57573",
    "email": "vro-gs-koy-03@ap.gov.in",
    "workIn2026": "RoFR individual and community forest rights deeds, revenue certifications."
  },
  {
    "id": "OFF-206",
    "name": "Sri T. Appala Swamy",
    "designation": "Welfare & Education Assistant (W&ED)",
    "level": "Grama Panchayat / Village",
    "mandal": "Koyyuru",
    "department": "Grama Sachivalayam System",
    "jurisdiction": "Rajendrapalem Grama Sachivalayam (Mapped Villages: Rajendrapalem, Bandaveedhi, Singavaram...)",
    "officeLocation": "Rajendrapalem Grama Sachivalayam Secretariat Building, Rajendrapalem",
    "phone": "+91 94909 57581",
    "mobile": "+91 94909 57581",
    "email": "wed-rajendrapalem@ap.gov.in",
    "workIn2026": "Hostel student biometric audit, verifying scholarship claims, student retention campaigns. Headquarter: Rajendrapalem, covering 6 tribal habitations."
  },
  {
    "id": "OFF-207",
    "name": "Sri K. Govinda Rao",
    "designation": "Panchayat Secretary (Grade V / VI)",
    "level": "Grama Panchayat / Village",
    "mandal": "Koyyuru",
    "department": "Panchayat Raj & Rural Governance",
    "jurisdiction": "Rajendrapalem Grama Sachivalayam Grama Panchayat",
    "officeLocation": "Rajendrapalem Grama Sachivalayam Secretariat, Rajendrapalem",
    "phone": "+91 94909 57582",
    "mobile": "+91 94909 57582",
    "email": "ps-gs-koy-04@ap.gov.in",
    "workIn2026": "Panchayat civic maintenance, water pipelines, sanitation drives. Serving population of 2,870 across 6 villages."
  },
  {
    "id": "OFF-208",
    "name": "Sri D. Suri Babu",
    "designation": "Village Revenue Officer (VRO)",
    "level": "Grama Panchayat / Village",
    "mandal": "Koyyuru",
    "department": "District Administration & Revenue",
    "jurisdiction": "Rajendrapalem Grama Sachivalayam Revenue Cluster",
    "officeLocation": "Rajendrapalem Grama Sachivalayam Secretariat, Rajendrapalem",
    "phone": "+91 94909 57583",
    "mobile": "+91 94909 57583",
    "email": "vro-gs-koy-04@ap.gov.in",
    "workIn2026": "Forest land survey, revenue adangals, issuing community certificates."
  }
];
}

function getFallbackAsrSachivalayams() {
  return [
  {
    "code": "GS-PAD-01",
    "name": "Paderu Central Sachivalayam",
    "mandal": "Paderu",
    "headquarter": "Paderu",
    "population": "6,850",
    "households": "1,620",
    "mappedVillages": [
      "Paderu",
      "Modapalli",
      "Kinthada",
      "Guttulaputtu",
      "Talasingi North",
      "Vanabangir",
      "Chinamuluru"
    ],
    "wed": {
      "name": "Sri G. Rambabu",
      "phone": "+91 94909 57201",
      "email": "wed-paderucentral@ap.gov.in",
      "role": "Biometric attendance verification, student hostel admissions, scholarship tracking for degree and polytechnic students."
    },
    "ps": {
      "name": "Smt. K. Bhavani",
      "phone": "+91 94909 57202",
      "role": "Urban-fringe Grama Panchayat sanitation, water supply, streetlight maintenance, issuing residence/income certificates."
    },
    "vro": {
      "name": "Sri P. Sanyasi Rao",
      "phone": "+91 94909 57203",
      "role": "Revenue records, 1/70 Act land verification, RoFR tribal pattas mutation."
    },
    "anm": {
      "name": "Smt. M. Parvathi, ANM",
      "phone": "+91 94909 57204",
      "role": "Student health screenings in government ashram hostels, universal vaccination, maternal health."
    },
    "mahilaPolice": {
      "name": "Kum. V. Lakshmi",
      "phone": "+91 94909 57205",
      "role": "Hostel security liaison, anti-ragging counseling, women safety coordination."
    }
  },
  {
    "code": "GS-PAD-02",
    "name": "Minumuluru Grama Sachivalayam",
    "mandal": "Paderu",
    "headquarter": "Minumuluru",
    "population": "4,120",
    "households": "940",
    "mappedVillages": [
      "Minumuluru",
      "Dokuluru",
      "Gompam",
      "Sanyasimetta",
      "Kujjili",
      "Pedaguda",
      "Konthili"
    ],
    "wed": {
      "name": "Sri M. Naresh Kumar",
      "phone": "+91 94909 57211",
      "email": "wed-minumuluru@ap.gov.in",
      "role": "Pre-matric & post-matric scholarship tracking, monitoring daily biometric attendance at Minumuluru Tribal Welfare School."
    },
    "ps": {
      "name": "Sri D. Satyanarayana",
      "phone": "+91 94909 57212",
      "role": "Panchayat civic works, rural connectivity, gravity water supply execution."
    },
    "vro": {
      "name": "Sri K. Appala Naidu",
      "phone": "+91 94909 57213",
      "role": "Land boundary surveys, forest clearance verification, issuing caste/community certificates."
    },
    "anm": {
      "name": "Smt. S. Devaki, ANM",
      "phone": "+91 94909 57214",
      "role": "Village clinic operation, anti-malaria drive, nutritional monitoring for tribal students."
    },
    "mahilaPolice": {
      "name": "Kum. T. Jyothi",
      "phone": "+91 94909 57215",
      "role": "Grievance redressal, child welfare vigilance, student transit protection."
    }
  },
  {
    "code": "GS-PAD-03",
    "name": "Talasingi Grama Sachivalayam",
    "mandal": "Paderu",
    "headquarter": "Talasingi",
    "population": "3,750",
    "households": "830",
    "mappedVillages": [
      "Talasingi",
      "Dallapalle",
      "Koraputtu",
      "Gandhinagar",
      "Gondipakalu",
      "Rayagedda"
    ],
    "wed": {
      "name": "Kum. P. Anuradha",
      "phone": "+91 94909 57221",
      "email": "wed-talasingi@ap.gov.in",
      "role": "Hostel admissions verification, Vidya Deevena fee reimbursement paperwork, attendance audits."
    },
    "ps": {
      "name": "Sri V. Govinda Rao",
      "phone": "+91 94909 57222",
      "role": "Jal Jeevan Mission drinking water taps, village cleanliness, solid waste collection."
    },
    "vro": {
      "name": "Sri B. Venkata Rao",
      "phone": "+91 94909 57223",
      "role": "Land title validation under 5th Schedule, protection of tribal holdings against non-tribal transfer."
    },
    "anm": {
      "name": "Smt. Ch. Mary, ANM",
      "phone": "+91 94909 57224",
      "role": "Primary immunization, emergency maternal ambulance coordination, seasonal fever screening."
    },
    "mahilaPolice": {
      "name": "Kum. K. Sunitha",
      "phone": "+91 94909 57225",
      "role": "Women safety awareness, school route surveillance, student counseling."
    }
  },
  {
    "code": "GS-PAD-04",
    "name": "Sukuru Grama Sachivalayam",
    "mandal": "Paderu",
    "headquarter": "Sukuru",
    "population": "3,280",
    "households": "750",
    "mappedVillages": [
      "Sukuru",
      "Kothavuru",
      "Cheruvuveedhi",
      "Lingavaram",
      "Konthili",
      "Boddagondi"
    ],
    "wed": {
      "name": "Sri K. Simhachalam",
      "phone": "+91 94909 57231",
      "email": "wed-sukuru@ap.gov.in",
      "role": "Student welfare grants, Vasathi Deevena lodging claims verification, out-of-school student identification."
    },
    "ps": {
      "name": "Sri G. Apparao",
      "phone": "+91 94909 57232",
      "role": "Gram Panchayat administration, drainage maintenance, solar light repairs."
    },
    "vro": {
      "name": "Sri T. Jagannadham",
      "phone": "+91 94909 57233",
      "role": "Adangal revenue entries, RoFR boundary demarcation, agricultural certificates."
    },
    "anm": {
      "name": "Smt. R. Padmavathi, ANM",
      "phone": "+91 94909 57234",
      "role": "Health checkups for adolescent girls, iron-folic supplementation, village health records."
    },
    "mahilaPolice": {
      "name": "Kum. M. Lavanya",
      "phone": "+91 94909 57235",
      "role": "Community policing, anti-substance abuse drives, Disha app enrollment."
    }
  },
  {
    "code": "GS-PAD-05",
    "name": "Vanabhasingi Grama Sachivalayam",
    "mandal": "Paderu",
    "headquarter": "Vanabhasingi",
    "population": "2,980",
    "households": "670",
    "mappedVillages": [
      "Vanabhasingi",
      "Chinamuluru",
      "Boddaputtu",
      "Meduru",
      "Lova",
      "Pedagaruvu"
    ],
    "wed": {
      "name": "Sri L. Prasad",
      "phone": "+91 94909 57241",
      "email": "wed-vanabhasingi@ap.gov.in",
      "role": "Hostel student attendance monitoring, transport allowance disbursement, academic support."
    },
    "ps": {
      "name": "Sri S. Ramana",
      "phone": "+91 94909 57242",
      "role": "Village development works, NREGS coordination, civic sanitation."
    },
    "vro": {
      "name": "Sri M. Krishnamurthy",
      "phone": "+91 94909 57243",
      "role": "Tribal land records verification, patta distribution follow-ups."
    },
    "anm": {
      "name": "Smt. T. Satyavathi, ANM",
      "phone": "+91 94909 57244",
      "role": "Maternal and child healthcare, village clinic diagnostic tests."
    },
    "mahilaPolice": {
      "name": "Kum. N. Swathi",
      "phone": "+91 94909 57245",
      "role": "Safety monitoring on school roads, village dispute conciliation."
    }
  },
  {
    "code": "GS-ARK-01",
    "name": "Araku Central Sachivalayam",
    "mandal": "Araku Valley",
    "headquarter": "Araku",
    "population": "7,400",
    "households": "1,750",
    "mappedVillages": [
      "Araku",
      "Ravvalaguda",
      "Gandhinagar",
      "Bosubeda",
      "Madala",
      "Labburu"
    ],
    "wed": {
      "name": "Sri P. Somasekhar",
      "phone": "+91 94909 57251",
      "email": "wed-aralucentral@ap.gov.in",
      "role": "Tribal Welfare Ashram school biometrics, Jagananna Vidya Deevena scholarship verification, hostel warden liaison."
    },
    "ps": {
      "name": "Sri K. Venkataramana",
      "phone": "+91 94909 57252",
      "role": "Tourist zone civic amenities, waste management, municipal-standard water supply."
    },
    "vro": {
      "name": "Sri Ch. Prasad",
      "phone": "+91 94909 57253",
      "role": "Revenue certifications, Land Transfer Regulation (LTR 1/70) vigilance, commercial lease audits."
    },
    "anm": {
      "name": "Smt. K. Jayaprada, ANM",
      "phone": "+91 94909 57254",
      "role": "Araku health surveillance, student dental and general hygiene clinics."
    },
    "mahilaPolice": {
      "name": "Kum. S. Uma",
      "phone": "+91 94909 57255",
      "role": "Tourist hub women protection, student travel safety, emergency helplines."
    }
  },
  {
    "code": "GS-ARK-02",
    "name": "Sunkarametta Grama Sachivalayam",
    "mandal": "Araku Valley",
    "headquarter": "Sunkarametta",
    "population": "3,650",
    "households": "810",
    "mappedVillages": [
      "Sunkarametta",
      "Guntaseema",
      "Tholam",
      "Malivalasa",
      "Kothuru",
      "Pothangi"
    ],
    "wed": {
      "name": "Sri D. Suresh Babu",
      "phone": "+91 94909 57261",
      "email": "wed-sunkarametta@ap.gov.in",
      "role": "High school attendance supervision, monitoring mid-day meal quality, tribal student transport aid."
    },
    "ps": {
      "name": "Sri B. Trinadha Rao",
      "phone": "+91 94909 57262",
      "role": "Ghat road hamlet water distribution, streetlight repairs, sanitation drives."
    },
    "vro": {
      "name": "Sri K. Demudu",
      "phone": "+91 94909 57263",
      "role": "Agricultural land records, coffee plantation ownership checks, RoFR titles."
    },
    "anm": {
      "name": "Smt. G. Radha, ANM",
      "phone": "+91 94909 57264",
      "role": "High-altitude health clinic, snakebite antivenom availability, seasonal flu screening."
    },
    "mahilaPolice": {
      "name": "Kum. R. Pushpa",
      "phone": "+91 94909 57265",
      "role": "Hostel security, child welfare coordination, anti-harassment vigilance."
    }
  },
  {
    "code": "GS-ARK-03",
    "name": "Padmapuram Grama Sachivalayam",
    "mandal": "Araku Valley",
    "headquarter": "Padmapuram",
    "population": "4,150",
    "households": "920",
    "mappedVillages": [
      "Padmapuram",
      "Malaguda",
      "Kothavalasa",
      "Kothaguda",
      "Cheepuruguda",
      "Boriguda"
    ],
    "wed": {
      "name": "Smt. M. Geetha",
      "phone": "+91 94909 57271",
      "email": "wed-padmapuram@ap.gov.in",
      "role": "Student scholarships verification, monitoring dropouts, biometric attendance synchronization."
    },
    "ps": {
      "name": "Sri V. Mohan Rao",
      "phone": "+91 94909 57272",
      "role": "Tourism zone eco-sanitation, garden vicinity civic amenities, drainage."
    },
    "vro": {
      "name": "Sri J. Nageswara Rao",
      "phone": "+91 94909 57273",
      "role": "Panchayat revenue boundary records, issuing community and domicile certificates."
    },
    "anm": {
      "name": "Smt. L. Bharathi, ANM",
      "phone": "+91 94909 57274",
      "role": "Health checkups for children, hemoglobin testing for anemia in tribal schools."
    },
    "mahilaPolice": {
      "name": "Kum. P. Saraswathi",
      "phone": "+91 94909 57275",
      "role": "Safety of tribal girls, child labor prevention, emergency helpline response."
    }
  },
  {
    "code": "GS-ARK-04",
    "name": "Madagada Grama Sachivalayam",
    "mandal": "Araku Valley",
    "headquarter": "Madagada",
    "population": "3,300",
    "households": "740",
    "mappedVillages": [
      "Madagada",
      "Chittempadu",
      "Golluru",
      "Chinna Labudu",
      "Peda Labudu",
      "Buriga"
    ],
    "wed": {
      "name": "Sri G. Srinivas",
      "phone": "+91 94909 57281",
      "email": "wed-madagada@ap.gov.in",
      "role": "Welfare scheme disbursement, tribal residential school attendance tracking, Vasathi Deevena."
    },
    "ps": {
      "name": "Sri S. Appalaraju",
      "phone": "+91 94909 57282",
      "role": "Water filter plant upkeep, CC road works, garbage disposal in agency hamlets."
    },
    "vro": {
      "name": "Sri M. Ramarao",
      "phone": "+91 94909 57283",
      "role": "Survey of podu lands, revenue certifications, land disputes conciliation."
    },
    "anm": {
      "name": "Smt. Y. Kumari, ANM",
      "phone": "+91 94909 57284",
      "role": "Immunization tracking, prenatal health care, school health cards."
    },
    "mahilaPolice": {
      "name": "Kum. K. Varalakshmi",
      "phone": "+91 94909 57285",
      "role": "Protection against domestic violence, student counseling in remote settlements."
    }
  },
  {
    "code": "GS-ANA-01",
    "name": "Borra Caves Grama Sachivalayam",
    "mandal": "Ananthagiri",
    "headquarter": "Borra",
    "population": "3,890",
    "households": "870",
    "mappedVillages": [
      "Borra",
      "Gupteswaram",
      "Katiki Waterfalls",
      "Kotturu",
      "Chilakalagadda",
      "Pedaguda"
    ],
    "wed": {
      "name": "Sri B. Rajesh Kumar",
      "phone": "+91 94909 57291",
      "email": "wed-borracaves@ap.gov.in",
      "role": "Hostel student attendance monitoring, welfare scholarship clearance, tribal education counseling."
    },
    "ps": {
      "name": "Sri M. Appanna",
      "phone": "+91 94909 57292",
      "role": "Borra tourist zone sanitation, solid waste management, drinking water distribution."
    },
    "vro": {
      "name": "Sri K. Somulu",
      "phone": "+91 94909 57293",
      "role": "Gosthani river basin revenue lands, 1/70 land regulations, RoFR certificates."
    },
    "anm": {
      "name": "Smt. P. Nirmala, ANM",
      "phone": "+91 94909 57294",
      "role": "Village clinic operations, anti-venom and emergency first aid for trekkers and locals."
    },
    "mahilaPolice": {
      "name": "Kum. T. Sandhya",
      "phone": "+91 94909 57295",
      "role": "Tourist zone safety, girl student security, 112 emergency response."
    }
  },
  {
    "code": "GS-ANA-02",
    "name": "Ananthagiri Central Sachivalayam",
    "mandal": "Ananthagiri",
    "headquarter": "Ananthagiri",
    "population": "4,600",
    "households": "1,050",
    "mappedVillages": [
      "Ananthagiri",
      "Gumma",
      "Karriguda",
      "Valasi",
      "Pinakota North",
      "Sivaramapuram"
    ],
    "wed": {
      "name": "Sri K. Venkata Ramana",
      "phone": "+91 94909 57301",
      "email": "wed-ananthagiricentral@ap.gov.in",
      "role": "Biometric attendance updates for Ananthagiri Govt Junior College, Jagananna Vidya Deevena approvals."
    },
    "ps": {
      "name": "Sri C. Madhusudhan Rao",
      "phone": "+91 94909 57302",
      "role": "Grama Panchayat administration, drinking water supply, coffee plantation labor welfare."
    },
    "vro": {
      "name": "Sri N. Govindarajulu",
      "phone": "+91 94909 57303",
      "role": "Land revenue collection, RoFR rights issuance, caste & income paperwork."
    },
    "anm": {
      "name": "Smt. G. Sridevi, ANM",
      "phone": "+91 94909 57304",
      "role": "Primary health clinic, institutional delivery transport, adolescent health checks."
    },
    "mahilaPolice": {
      "name": "Kum. S. Kalyani",
      "phone": "+91 94909 57305",
      "role": "Hostel security audits, combating child marriage, helpline liaison."
    }
  },
  {
    "code": "GS-ANA-03",
    "name": "Tokuru Grama Sachivalayam",
    "mandal": "Ananthagiri",
    "headquarter": "Tokuru",
    "population": "2,840",
    "households": "640",
    "mappedVillages": [
      "Tokuru",
      "Pedabidda",
      "Chinnabidda",
      "Kithalangi",
      "Boddaguda",
      "Gorapur"
    ],
    "wed": {
      "name": "Kum. R. Manjula",
      "phone": "+91 94909 57311",
      "email": "wed-tokuru@ap.gov.in",
      "role": "Primary school attendance monitoring, Vasathi Deevena lodgings verification."
    },
    "ps": {
      "name": "Sri P. Bangarayya",
      "phone": "+91 94909 57312",
      "role": "Panchayat civic upkeep, solar lighting, rainwater conservation works."
    },
    "vro": {
      "name": "Sri B. Jagannadham",
      "phone": "+91 94909 57313",
      "role": "Agency land boundary verification, protection of tribal ownership rights."
    },
    "anm": {
      "name": "Smt. D. Chandrakala, ANM",
      "phone": "+91 94909 57314",
      "role": "Immunization drives, fever survey in remote tribal habitations."
    },
    "mahilaPolice": {
      "name": "Kum. V. Bhavani",
      "phone": "+91 94909 57315",
      "role": "Village dispute mediation, safety awareness for high school girls."
    }
  },
  {
    "code": "GS-DUM-01",
    "name": "Dumbriguda Central Sachivalayam",
    "mandal": "Dumbriguda",
    "headquarter": "Dumbriguda",
    "population": "5,120",
    "households": "1,180",
    "mappedVillages": [
      "Dumbriguda",
      "Chaparai",
      "Sagulu",
      "Kollaput",
      "Boddaputtu",
      "Guntaguda"
    ],
    "wed": {
      "name": "Sri Ch. Nageswara Rao",
      "phone": "+91 94909 57321",
      "email": "wed-dumbrigudacentral@ap.gov.in",
      "role": "Hostel admissions verification, biometric attendance reconciliation, Vidya Deevena tracking."
    },
    "ps": {
      "name": "Sri S. Venkateswarlu",
      "phone": "+91 94909 57322",
      "role": "Chaparai tourist spot cleanliness, village drinking water, drainage maintenance."
    },
    "vro": {
      "name": "Sri M. Ramu",
      "phone": "+91 94909 57323",
      "role": "Forest rights documentation, verifying tribal caste credentials for scholarship candidates."
    },
    "anm": {
      "name": "Smt. P. Lakshmi, ANM",
      "phone": "+91 94909 57324",
      "role": "Weekly health camp in Chaparai area, malaria rapid diagnostics, nutritional packets."
    },
    "mahilaPolice": {
      "name": "Kum. L. Padmaja",
      "phone": "+91 94909 57325",
      "role": "Chaparai tourist safety, student protection, women emergency reporting."
    }
  },
  {
    "code": "GS-DUM-02",
    "name": "Kinchumanda Grama Sachivalayam",
    "mandal": "Dumbriguda",
    "headquarter": "Kinchumanda",
    "population": "3,410",
    "households": "760",
    "mappedVillages": [
      "Kinchumanda",
      "Gasaba",
      "Rangasila",
      "Kandrum",
      "Malivalasa",
      "Badamputtu"
    ],
    "wed": {
      "name": "Sri T. Appala Swamy",
      "phone": "+91 94909 57331",
      "email": "wed-kinchumanda@ap.gov.in",
      "role": "Student welfare grants, hostel biometric verification, mid-day meal quality audit."
    },
    "ps": {
      "name": "Sri K. Gurunadham",
      "phone": "+91 94909 57332",
      "role": "Civic sanitation, Jal Jeevan Mission pipe connectivity, road repairs."
    },
    "vro": {
      "name": "Sri P. Trinadha Rao",
      "phone": "+91 94909 57333",
      "role": "Agency adangal updates, RoFR title deeds distribution, 1/70 compliance."
    },
    "anm": {
      "name": "Smt. G. Sarada, ANM",
      "phone": "+91 94909 57334",
      "role": "Primary care clinic, anemia screening for adolescent students, routine vaccination."
    },
    "mahilaPolice": {
      "name": "Kum. K. Madhavi",
      "phone": "+91 94909 57335",
      "role": "Community vigilance, prevention of early marriage, girls' helpline monitoring."
    }
  },
  {
    "code": "GS-DUM-03",
    "name": "Kilagada Grama Sachivalayam",
    "mandal": "Dumbriguda",
    "headquarter": "Kilagada",
    "population": "2,950",
    "households": "660",
    "mappedVillages": [
      "Kilagada",
      "Gondivalasa",
      "Pedapadmapuram",
      "Badamputtu",
      "Gannela",
      "Dallapalle"
    ],
    "wed": {
      "name": "Smt. B. Swarna Latha",
      "phone": "+91 94909 57341",
      "email": "wed-kilagada@ap.gov.in",
      "role": "Monitoring tribal student attendance at Girijan ashram high schools, scholarship approvals."
    },
    "ps": {
      "name": "Sri N. Prabhakara Rao",
      "phone": "+91 94909 57342",
      "role": "Water reservoir maintenance, village hygiene, street lighting."
    },
    "vro": {
      "name": "Sri D. Satyam",
      "phone": "+91 94909 57343",
      "role": "Tribal land records verification, issuance of nativity and integrated certificates."
    },
    "anm": {
      "name": "Smt. V. Anuradha, ANM",
      "phone": "+91 94909 57344",
      "role": "Village clinic diagnostics, fever surveillance, maternal wellness programs."
    },
    "mahilaPolice": {
      "name": "Kum. R. Sandhya",
      "phone": "+91 94909 57345",
      "role": "Student counseling, anti-ragging support, women safety helpline coordination."
    }
  },
  {
    "code": "GS-HUK-01",
    "name": "Hukumpeta Central Sachivalayam",
    "mandal": "Hukumpeta",
    "headquarter": "Hukumpeta",
    "population": "4,850",
    "households": "1,100",
    "mappedVillages": [
      "Hukumpeta",
      "Bakuru Road",
      "Mattam",
      "Pedaguda",
      "Pathakota",
      "Seethagunta"
    ],
    "wed": {
      "name": "Sri M. Venkatesh",
      "phone": "+91 94909 57351",
      "email": "wed-hukumpetacentral@ap.gov.in",
      "role": "Hukumpeta Junior College & Ashram school attendance management, scholarship paperwork."
    },
    "ps": {
      "name": "Sri P. Ramachandra Rao",
      "phone": "+91 94909 57352",
      "role": "Mandal HQ Gram Panchayat governance, drinking water management, sanitation."
    },
    "vro": {
      "name": "Sri S. Demudu",
      "phone": "+91 94909 57353",
      "role": "Panchayat land surveys, tribal occupancy rights, issuing legal heir certificates."
    },
    "anm": {
      "name": "Smt. T. Satyavathi, ANM",
      "phone": "+91 94909 57354",
      "role": "Health checkups for hostel students, iron supplementation, malaria testing."
    },
    "mahilaPolice": {
      "name": "Kum. M. Sailaja",
      "phone": "+91 94909 57355",
      "role": "Hostel security visits, Disha app awareness, school student safety."
    }
  },
  {
    "code": "GS-HUK-02",
    "name": "Bakuru Grama Sachivalayam",
    "mandal": "Hukumpeta",
    "headquarter": "Bakuru",
    "population": "3,250",
    "households": "720",
    "mappedVillages": [
      "Bakuru",
      "Thadigiri",
      "Gunjiguda",
      "Sangada",
      "Chinnagaruvu",
      "Buriga"
    ],
    "wed": {
      "name": "Sri D. Kameswara Rao",
      "phone": "+91 94909 57361",
      "email": "wed-bakuru@ap.gov.in",
      "role": "Daily biometric attendance audit, Vasathi Deevena lodging confirmation, student retention."
    },
    "ps": {
      "name": "Sri G. Suri Babu",
      "phone": "+91 94909 57362",
      "role": "Drinking water borewell repairs, village drain cleaning, sanitation oversight."
    },
    "vro": {
      "name": "Sri K. Apparao",
      "phone": "+91 94909 57363",
      "role": "Forest land mapping, verification of resident tribal certificates."
    },
    "anm": {
      "name": "Smt. K. Lalitha, ANM",
      "phone": "+91 94909 57364",
      "role": "Clinic care, immunization sessions, tracking health of pregnant tribal mothers."
    },
    "mahilaPolice": {
      "name": "Kum. S. Sujatha",
      "phone": "+91 94909 57365",
      "role": "Child protection, girl student support, monitoring remote village pathways."
    }
  },
  {
    "code": "GS-HUK-03",
    "name": "Mattam Grama Sachivalayam",
    "mandal": "Hukumpeta",
    "headquarter": "Mattam",
    "population": "2,780",
    "households": "610",
    "mappedVillages": [
      "Mattam",
      "Teerthalu",
      "Chinnaguda",
      "Kongaputtu",
      "Valasagedda",
      "Gondi"
    ],
    "wed": {
      "name": "Kum. G. Hemalatha",
      "phone": "+91 94909 57371",
      "email": "wed-mattam@ap.gov.in",
      "role": "Ashram school attendance monitoring, distribution of school supplies and uniforms."
    },
    "ps": {
      "name": "Sri R. Simhachalam",
      "phone": "+91 94909 57372",
      "role": "Panchayat development schemes, rural employment guarantee works."
    },
    "vro": {
      "name": "Sri Ch. Malleswara Rao",
      "phone": "+91 94909 57373",
      "role": "Adangal revenue entries, RoFR patta boundary resolution."
    },
    "anm": {
      "name": "Smt. N. Padma, ANM",
      "phone": "+91 94909 57374",
      "role": "Village clinic fever clinic, pulse polio coordination, adolescent health."
    },
    "mahilaPolice": {
      "name": "Kum. B. Renuka",
      "phone": "+91 94909 57375",
      "role": "Grievance management, anti-ragging support, women safety helpline."
    }
  },
  {
    "code": "GS-PED-01",
    "name": "Pedabayalu Central Sachivalayam",
    "mandal": "Pedabayalu",
    "headquarter": "Pedabayalu",
    "population": "4,620",
    "households": "1,040",
    "mappedVillages": [
      "Pedabayalu",
      "Gomangi Road",
      "Jangaridi",
      "Rudraram",
      "Seekari",
      "Boddaputtu"
    ],
    "wed": {
      "name": "Sri V. Mohan Babu",
      "phone": "+91 94909 57381",
      "email": "wed-pedabayalucentral@ap.gov.in",
      "role": "Biometric attendance updates for tribal schools, Jagananna Vidya Deevena tracking."
    },
    "ps": {
      "name": "Sri S. Demudu",
      "phone": "+91 94909 57382",
      "role": "Panchayat water pipelines, sanitation drives, village infrastructure."
    },
    "vro": {
      "name": "Sri K. Somasekhar",
      "phone": "+91 94909 57383",
      "role": "1/70 land protection, RoFR community forest rights, issuing certificates."
    },
    "anm": {
      "name": "Smt. M. Saraswathi, ANM",
      "phone": "+91 94909 57384",
      "role": "High-risk pregnancy care, seasonal malaria screening, student health logs."
    },
    "mahilaPolice": {
      "name": "Kum. T. Vijaya",
      "phone": "+91 94909 57385",
      "role": "Student safety, community policing in weekly tribal shandies (haats)."
    }
  },
  {
    "code": "GS-PED-02",
    "name": "Gomangi Grama Sachivalayam",
    "mandal": "Pedabayalu",
    "headquarter": "Gomangi",
    "population": "3,110",
    "households": "690",
    "mappedVillages": [
      "Gomangi",
      "Boddaputtu",
      "Lingeti",
      "Thumpada",
      "Chittempadu",
      "Kondaguda"
    ],
    "wed": {
      "name": "Sri P. Sriramulu",
      "phone": "+91 94909 57391",
      "email": "wed-gomangi@ap.gov.in",
      "role": "Tribal student attendance verification, hostel admission assistance, welfare grants."
    },
    "ps": {
      "name": "Sri G. Nagesh",
      "phone": "+91 94909 57392",
      "role": "Village sanitation, gravity flow water scheme repairs, NREGS payments."
    },
    "vro": {
      "name": "Sri T. Appanna",
      "phone": "+91 94909 57393",
      "role": "Land revenue surveys, verifying resident tribal records for admissions."
    },
    "anm": {
      "name": "Smt. S. Lakshmi, ANM",
      "phone": "+91 94909 57394",
      "role": "Village clinic medicines dispensing, maternal care, child nutrition."
    },
    "mahilaPolice": {
      "name": "Kum. K. Uma",
      "phone": "+91 94909 57395",
      "role": "Safety of tribal school students, domestic dispute conciliation."
    }
  },
  {
    "code": "GS-PED-03",
    "name": "Aradakota Grama Sachivalayam",
    "mandal": "Pedabayalu",
    "headquarter": "Aradakota",
    "population": "2,890",
    "households": "630",
    "mappedVillages": [
      "Aradakota",
      "Bheemaram",
      "Korrapalli",
      "Vanthala",
      "Cheedipalem",
      "Bangarumetta"
    ],
    "wed": {
      "name": "Sri K. Lakshman Rao",
      "phone": "+91 94909 57401",
      "email": "wed-aradakota@ap.gov.in",
      "role": "Monitoring student attendance in remote settlements, Vasathi Deevena lodging confirmation."
    },
    "ps": {
      "name": "Sri M. Jagannadha Rao",
      "phone": "+91 94909 57402",
      "role": "Panchayat civic amenities, community hall maintenance, solar lighting."
    },
    "vro": {
      "name": "Sri B. Sanyasirao",
      "phone": "+91 94909 57403",
      "role": "RoFR individual pattas, revenue record verification."
    },
    "anm": {
      "name": "Smt. R. Santhoshi, ANM",
      "phone": "+91 94909 57404",
      "role": "Village clinic primary care, anti-malaria spraying follow-ups."
    },
    "mahilaPolice": {
      "name": "Kum. P. Deepa",
      "phone": "+91 94909 57405",
      "role": "Women empowerment, girl child education counseling."
    }
  },
  {
    "code": "GS-MUN-01",
    "name": "Munchingiputtu Central Sachivalayam",
    "mandal": "Munchingiputtu",
    "headquarter": "Munchingiputtu",
    "population": "5,350",
    "households": "1,220",
    "mappedVillages": [
      "Munchingiputtu",
      "Jolaput Road",
      "Sujanakota Junction",
      "Onakadelli Border",
      "Padalapadu",
      "Burugupadu"
    ],
    "wed": {
      "name": "Sri S. Dharma Rao",
      "phone": "+91 94909 57411",
      "email": "wed-munchingiputtucentral@ap.gov.in",
      "role": "Border agency student attendance verification, inter-state tribal student verification, welfare aid."
    },
    "ps": {
      "name": "Sri K. Apparao",
      "phone": "+91 94909 57412",
      "role": "Mandal HQ civic works, solid waste management, drinking water supply."
    },
    "vro": {
      "name": "Sri M. Somulu",
      "phone": "+91 94909 57413",
      "role": "Border area land records, 1/70 land alienation enforcement, RoFR documentation."
    },
    "anm": {
      "name": "Smt. G. Vani, ANM",
      "phone": "+91 94909 57414",
      "role": "CHC liaison, student infectious disease screening, maternity ambulance."
    },
    "mahilaPolice": {
      "name": "Kum. A. Bharathi",
      "phone": "+91 94909 57415",
      "role": "Border checkpost vigilance, child trafficking prevention, Disha response."
    }
  },
  {
    "code": "GS-MUN-02",
    "name": "Jolaput Grama Sachivalayam",
    "mandal": "Munchingiputtu",
    "headquarter": "Jolaput",
    "population": "3,820",
    "households": "860",
    "mappedVillages": [
      "Jolaput",
      "Machkund Colony",
      "Mattaguda",
      "Cheepurupalli",
      "Konam",
      "Sangam"
    ],
    "wed": {
      "name": "Sri T. Satyanarayana",
      "phone": "+91 94909 57421",
      "email": "wed-jolaput@ap.gov.in",
      "role": "Hydro project colony student attendance, Jagananna Vidya Deevena tracking, hostel biometrics."
    },
    "ps": {
      "name": "Sri P. Govinda Rao",
      "phone": "+91 94909 57422",
      "role": "Hydro dam colony civic amenities, water pipeline maintenance, lighting."
    },
    "vro": {
      "name": "Sri B. Venkanna",
      "phone": "+91 94909 57423",
      "role": "Dam submergence land rehabilitation records, issuing certificates."
    },
    "anm": {
      "name": "Smt. K. Subhadra, ANM",
      "phone": "+91 94909 57424",
      "role": "Machkund basin health clinic, waterborne disease prevention, vaccination."
    },
    "mahilaPolice": {
      "name": "Kum. M. Lavanya",
      "phone": "+91 94909 57425",
      "role": "Inter-state border security, student transit safety, emergency helpline."
    }
  },
  {
    "code": "GS-MUN-03",
    "name": "Sujanakota Grama Sachivalayam",
    "mandal": "Munchingiputtu",
    "headquarter": "Sujanakota",
    "population": "2,740",
    "households": "610",
    "mappedVillages": [
      "Sujanakota",
      "Bompodu",
      "Bodaputtu",
      "Vanjangipadu",
      "Barasingi",
      "Thalanguda"
    ],
    "wed": {
      "name": "Sri M. Ramu",
      "phone": "+91 94909 57431",
      "email": "wed-sujanakota@ap.gov.in",
      "role": "Tracking student enrollment in tribal hamlets, mid-day meal verification."
    },
    "ps": {
      "name": "Sri S. Kameswara Rao",
      "phone": "+91 94909 57432",
      "role": "Panchayat administration, borewell maintenance, rural track clearance."
    },
    "vro": {
      "name": "Sri D. Trinadha",
      "phone": "+91 94909 57433",
      "role": "Forest rights documentation, verifying tribal caste status."
    },
    "anm": {
      "name": "Smt. P. Mary, ANM",
      "phone": "+91 94909 57434",
      "role": "Primary care, malaria rapid testing, child nutrition counseling."
    },
    "mahilaPolice": {
      "name": "Kum. T. Rajeswari",
      "phone": "+91 94909 57435",
      "role": "Village women safety, reporting illicit brewing, student counseling."
    }
  },
  {
    "code": "GS-GMD-01",
    "name": "G. Madugula Central Sachivalayam",
    "mandal": "G. Madugula",
    "headquarter": "G. Madugula",
    "population": "5,450",
    "households": "1,240",
    "mappedVillages": [
      "G. Madugula",
      "Solabham",
      "Nurmati Border",
      "Vanchula",
      "Bheemavaram",
      "Chinamadugula"
    ],
    "wed": {
      "name": "Sri V. Jagannadha Rao",
      "phone": "+91 94909 57441",
      "email": "wed-gmadugulacentral@ap.gov.in",
      "role": "Ashram school attendance monitoring, Vidya Deevena tracking, student hostel admissions."
    },
    "ps": {
      "name": "Sri K. Trinadha Rao",
      "phone": "+91 94909 57442",
      "role": "Mandal HQ civic services, water storage tanks, street cleanliness, NREGS."
    },
    "vro": {
      "name": "Sri P. Sanyasirao",
      "phone": "+91 94909 57443",
      "role": "Revenue records, 1/70 land act vigilance, tribal ownership patta mutations."
    },
    "anm": {
      "name": "Smt. M. Anasuya, ANM",
      "phone": "+91 94909 57444",
      "role": "CHC hospital coordination, student vision and dental screenings."
    },
    "mahilaPolice": {
      "name": "Kum. S. Bhavani",
      "phone": "+91 94909 57445",
      "role": "Hostel security audits, counseling for adolescent girls, Disha assistance."
    }
  },
  {
    "code": "GS-GMD-02",
    "name": "Nurmati (Vanjangi Hills) Sachivalayam",
    "mandal": "G. Madugula",
    "headquarter": "Nurmati",
    "population": "3,520",
    "households": "780",
    "mappedVillages": [
      "Nurmati",
      "Vanjangi",
      "Kodingipadu",
      "Bodalanka",
      "Pedaguda",
      "Meghala Hills"
    ],
    "wed": {
      "name": "Sri Ch. Suresh Kumar",
      "phone": "+91 94909 57451",
      "email": "wed-nurmati@ap.gov.in",
      "role": "High-altitude student attendance supervision, Vasathi Deevena lodging confirmation."
    },
    "ps": {
      "name": "Sri G. Venkata Rao",
      "phone": "+91 94909 57452",
      "role": "Vanjangi cloud hills tourist civic cleanliness, drinking water distribution."
    },
    "vro": {
      "name": "Sri M. Appala Naidu",
      "phone": "+91 94909 57453",
      "role": "Horticulture land mapping, coffee plantation land verification, RoFR titles."
    },
    "anm": {
      "name": "Smt. K. Sunitha, ANM",
      "phone": "+91 94909 57454",
      "role": "Hill-top village clinic, anti-snake venom availability, seasonal fever testing."
    },
    "mahilaPolice": {
      "name": "Kum. P. Geetha",
      "phone": "+91 94909 57455",
      "role": "Vanjangi viewpoint safety, child welfare monitoring, emergency 112 calls."
    }
  },
  {
    "code": "GS-GMD-03",
    "name": "Solabham Grama Sachivalayam",
    "mandal": "G. Madugula",
    "headquarter": "Solabham",
    "population": "2,680",
    "households": "590",
    "mappedVillages": [
      "Solabham",
      "Singarbha",
      "Boddagondi",
      "Pulusumamidi",
      "Kinchumanda",
      "Kothapalli"
    ],
    "wed": {
      "name": "Sri T. Prasad",
      "phone": "+91 94909 57461",
      "email": "wed-solabham@ap.gov.in",
      "role": "Tribal education schemes, checking mid-day meal quality, student attendance logs."
    },
    "ps": {
      "name": "Sri D. Satyanarayana",
      "phone": "+91 94909 57462",
      "role": "Panchayat governance, borewell operations, road repairs under tribal sub-plan."
    },
    "vro": {
      "name": "Sri S. Ramarao",
      "phone": "+91 94909 57463",
      "role": "Land title records, resolving podu land disputes."
    },
    "anm": {
      "name": "Smt. R. Dhanalakshmi, ANM",
      "phone": "+91 94909 57464",
      "role": "Primary immunization, maternal nutrition, health cards."
    },
    "mahilaPolice": {
      "name": "Kum. N. Sailaja",
      "phone": "+91 94909 57465",
      "role": "Community mediation, student safety during morning school commutes."
    }
  },
  {
    "code": "GS-CHNT-01",
    "name": "Chintapalli Central Sachivalayam",
    "mandal": "Chintapalli",
    "headquarter": "Chintapalli",
    "population": "6,400",
    "households": "1,480",
    "mappedVillages": [
      "Chintapalli",
      "Agricultural Research Station",
      "Balapam",
      "Kothavuru",
      "Busiguda",
      "Kudumulapadu"
    ],
    "wed": {
      "name": "Sri K. Venkata Subba Rao",
      "phone": "+91 94909 57471",
      "email": "wed-chintapallicentral@ap.gov.in",
      "role": "Supervision of biometric attendance in Chintapalli degree & polytechnic colleges, Jagananna Vidya Deevena."
    },
    "ps": {
      "name": "Sri M. Sambasiva Rao",
      "phone": "+91 94909 57472",
      "role": "Mandal HQ civic administration, water filtration plants, sanitation oversight."
    },
    "vro": {
      "name": "Sri S. Sanyasi Rao",
      "phone": "+91 94909 57473",
      "role": "1/70 land act protection, revenue adangal records, issuing caste/community certificates."
    },
    "anm": {
      "name": "Smt. T. Subhashini, ANM",
      "phone": "+91 94909 57474",
      "role": "Area Hospital liaison, health checkups in residential tribal hostels."
    },
    "mahilaPolice": {
      "name": "Kum. D. Roja",
      "phone": "+91 94909 57475",
      "role": "College campus anti-ragging vigilance, student helpline, Disha protection."
    }
  },
  {
    "code": "GS-CHNT-02",
    "name": "Lambasingi (Kashmir of AP) Sachivalayam",
    "mandal": "Chintapalli",
    "headquarter": "Lambasingi",
    "population": "4,200",
    "households": "950",
    "mappedVillages": [
      "Lambasingi (Cheruvula Venam)",
      "Bodakondamma",
      "Appannapalem",
      "Chinnarajupakalu",
      "Pedarajupakalu",
      "Korukonda"
    ],
    "wed": {
      "name": "Sri B. Anand Kumar",
      "phone": "+91 94909 57481",
      "email": "wed-lambasingi@ap.gov.in",
      "role": "Sub-zero climate student welfare, attendance monitoring at Lambasingi High School, winter clothing grants."
    },
    "ps": {
      "name": "Sri P. Kondalarao",
      "phone": "+91 94909 57482",
      "role": "Eco-tourism hub civic amenities, night lighting, waste disposal, continuous water supply."
    },
    "vro": {
      "name": "Sri G. Appalaraju",
      "phone": "+91 94909 57483",
      "role": "Commercial resort land survey, checking 1/70 land restrictions, RoFR forest pattas."
    },
    "anm": {
      "name": "Smt. S. Padma, ANM",
      "phone": "+91 94909 57484",
      "role": "Cold-wave health clinics, asthma and hypothermia treatment, emergency first aid."
    },
    "mahilaPolice": {
      "name": "Kum. K. Divya",
      "phone": "+91 94909 57485",
      "role": "Tourist zone safety, girl student transit protection, anti-eve teasing drives."
    }
  },
  {
    "code": "GS-CHNT-03",
    "name": "Tajangi Grama Sachivalayam",
    "mandal": "Chintapalli",
    "headquarter": "Tajangi",
    "population": "3,100",
    "households": "690",
    "mappedVillages": [
      "Tajangi",
      "Sanyasamma Palem",
      "Korukonda",
      "Lakkavarapukota",
      "Cheruvuru",
      "Bennavaram"
    ],
    "wed": {
      "name": "Sri G. Mahesh",
      "phone": "+91 94909 57491",
      "email": "wed-tajangi@ap.gov.in",
      "role": "Reservoir catchment student attendance, scholarship tracking, mid-day meal verification."
    },
    "ps": {
      "name": "Sri K. Somulu",
      "phone": "+91 94909 57492",
      "role": "Tajangi reservoir eco-zone sanitation, drinking water lines, solar street lights."
    },
    "vro": {
      "name": "Sri Ch. Venkataramana",
      "phone": "+91 94909 57493",
      "role": "Catchment revenue land records, RoFR rights, issuing resident certificates."
    },
    "anm": {
      "name": "Smt. M. Kanthamma, ANM",
      "phone": "+91 94909 57494",
      "role": "Village clinic operation, water contamination checks, maternal care."
    },
    "mahilaPolice": {
      "name": "Kum. T. Sandhya",
      "phone": "+91 94909 57495",
      "role": "Tourism safety, child welfare monitoring, emergency assistance."
    }
  },
  {
    "code": "GS-CHNT-04",
    "name": "Lothugedda Grama Sachivalayam",
    "mandal": "Chintapalli",
    "headquarter": "Lothugedda",
    "population": "3,350",
    "households": "740",
    "mappedVillages": [
      "Lothugedda",
      "Komaravolu",
      "Regallu",
      "Pedagaruvu",
      "Ramachandrapuram",
      "Kudumulapadu"
    ],
    "wed": {
      "name": "Sri P. Satyanarayana",
      "phone": "+91 94909 57501",
      "email": "wed-lothugedda@ap.gov.in",
      "role": "Hostel student biometric audit, verifying Vasathi Deevena claims, school retention campaigns."
    },
    "ps": {
      "name": "Sri S. Simhachalam",
      "phone": "+91 94909 57502",
      "role": "Panchayat civic maintenance, water pipelines, sanitation drives."
    },
    "vro": {
      "name": "Sri D. Jagannadham",
      "phone": "+91 94909 57503",
      "role": "Forest land survey, revenue adangals, issuing community certificates."
    },
    "anm": {
      "name": "Smt. G. Bhavani, ANM",
      "phone": "+91 94909 57504",
      "role": "Malaria eradication, immunization, village clinic diagnostic services."
    },
    "mahilaPolice": {
      "name": "Kum. B. Sailaja",
      "phone": "+91 94909 57505",
      "role": "Safety of tribal girls, anti-child marriage vigilance, community counseling."
    }
  },
  {
    "code": "GS-GKV-01",
    "name": "G.K. Veedhi Central Sachivalayam",
    "mandal": "G.K. Veedhi",
    "headquarter": "G.K. Veedhi",
    "population": "5,200",
    "households": "1,190",
    "mappedVillages": [
      "G.K. Veedhi",
      "Sapparla Road",
      "Darakonda Border",
      "RV Nagar Junction",
      "Sileru Road",
      "Cheruvuru"
    ],
    "wed": {
      "name": "Sri M. Surya Prakash",
      "phone": "+91 94909 57511",
      "email": "wed-gkveedhicentral@ap.gov.in",
      "role": "Monitoring biometric attendance in G.K. Veedhi Govt Junior College and ashram hostels, Vidya Deevena tracking."
    },
    "ps": {
      "name": "Sri P. Nageswara Rao",
      "phone": "+91 94909 57512",
      "role": "Mandal HQ civic administration, water filtration, drainage works, NREGS."
    },
    "vro": {
      "name": "Sri K. Appala Naidu",
      "phone": "+91 94909 57513",
      "role": "1/70 land regulations enforcement, RoFR tribal pattas, revenue certifications."
    },
    "anm": {
      "name": "Smt. T. Parvathi, ANM",
      "phone": "+91 94909 57514",
      "role": "PHC coordination, student health screening, rapid malaria testing."
    },
    "mahilaPolice": {
      "name": "Kum. S. Kamala",
      "phone": "+91 94909 57515",
      "role": "Student safety, Disha helpline response, hostel security inspections."
    }
  },
  {
    "code": "GS-GKV-02",
    "name": "Darakonda Grama Sachivalayam",
    "mandal": "G.K. Veedhi",
    "headquarter": "Darakonda",
    "population": "3,480",
    "households": "770",
    "mappedVillages": [
      "Darakonda",
      "Pedavalasa",
      "Kothaguda",
      "Jerrila",
      "Thummala",
      "Gondi"
    ],
    "wed": {
      "name": "Sri B. Venkatesh",
      "phone": "+91 94909 57521",
      "email": "wed-darakonda@ap.gov.in",
      "role": "Tribal education schemes, checking mid-day meal quality, student attendance audits."
    },
    "ps": {
      "name": "Sri G. Suri Babu",
      "phone": "+91 94909 57522",
      "role": "Gravity water supply, village solar electrification, road repairs."
    },
    "vro": {
      "name": "Sri M. Demudu",
      "phone": "+91 94909 57523",
      "role": "Bauxite zone land rights protection, verifying tribal land occupancy."
    },
    "anm": {
      "name": "Smt. K. Venkatalakshmi, ANM",
      "phone": "+91 94909 57524",
      "role": "Village clinic operations, fever control, maternal wellness."
    },
    "mahilaPolice": {
      "name": "Kum. R. Uma",
      "phone": "+91 94909 57525",
      "role": "Community vigilance, student safety on forest tracks, counseling."
    }
  },
  {
    "code": "GS-GKV-03",
    "name": "Sileru Hydro-Colony Sachivalayam",
    "mandal": "G.K. Veedhi",
    "headquarter": "Sileru",
    "population": "4,600",
    "households": "1,030",
    "mappedVillages": [
      "Sileru Hydro Colony",
      "Mottuguda",
      "Guntavada",
      "Polluru",
      "Dummukonda",
      "Chintoor Border"
    ],
    "wed": {
      "name": "Sri Ch. Ramakrishna",
      "phone": "+91 94909 57531",
      "email": "wed-sileru@ap.gov.in",
      "role": "Power project area student attendance tracking, technical training enrollment, scholarship validation."
    },
    "ps": {
      "name": "Sri S. Govinda Rao",
      "phone": "+91 94909 57532",
      "role": "Sileru river basin sanitation, water filtration, industrial zone civic hygiene."
    },
    "vro": {
      "name": "Sri T. Sanyasirao",
      "phone": "+91 94909 57533",
      "role": "Inter-state border revenue records, land mutations, issuing certificates."
    },
    "anm": {
      "name": "Smt. P. Sarojini, ANM",
      "phone": "+91 94909 57534",
      "role": "Industrial colony clinic, seasonal disease surveillance, student vaccination."
    },
    "mahilaPolice": {
      "name": "Kum. M. Aruna",
      "phone": "+91 94909 57535",
      "role": "Border area women protection, night bus surveillance, student safety."
    }
  },
  {
    "code": "GS-GKV-04",
    "name": "Sapparla Grama Sachivalayam",
    "mandal": "G.K. Veedhi",
    "headquarter": "Sapparla",
    "population": "2,920",
    "households": "650",
    "mappedVillages": [
      "Sapparla",
      "Malavaram",
      "Yerrabommala",
      "Chinthakarra",
      "Kondavanthala",
      "Boddagandi"
    ],
    "wed": {
      "name": "Sri P. Lakshmana Murthy",
      "phone": "+91 94909 57541",
      "email": "wed-sapparla@ap.gov.in",
      "role": "Ashram school attendance monitoring, distribution of study kits, Vasathi Deevena."
    },
    "ps": {
      "name": "Sri K. Trinadha",
      "phone": "+91 94909 57542",
      "role": "Panchayat development, drinking water tap connections, rural sanitation."
    },
    "vro": {
      "name": "Sri S. Apparao",
      "phone": "+91 94909 57543",
      "role": "RoFR title deeds demarcation, protection of tribal farmland."
    },
    "anm": {
      "name": "Smt. D. Kumari, ANM",
      "phone": "+91 94909 57544",
      "role": "Highland village clinic, child immunization, maternal nutrition."
    },
    "mahilaPolice": {
      "name": "Kum. G. Satyavathi",
      "phone": "+91 94909 57545",
      "role": "Community dispute resolution, girl child education counseling."
    }
  },
  {
    "code": "GS-KOY-01",
    "name": "Koyyuru Central Sachivalayam",
    "mandal": "Koyyuru",
    "headquarter": "Koyyuru",
    "population": "5,800",
    "households": "1,310",
    "mappedVillages": [
      "Koyyuru",
      "Mampa Junction",
      "Rajendrapalem Road",
      "Downuru Border",
      "Buddapadu",
      "Revallu"
    ],
    "wed": {
      "name": "Sri D. Someswara Rao",
      "phone": "+91 94909 57551",
      "email": "wed-koyyurucentral@ap.gov.in",
      "role": "Biometric attendance updates for Koyyuru Govt Junior College, Jagananna Vidya Deevena tracking."
    },
    "ps": {
      "name": "Sri M. Appalaraju",
      "phone": "+91 94909 57552",
      "role": "Mandal HQ civic administration, street drainage, public water supply."
    },
    "vro": {
      "name": "Sri K. Sanyasirao",
      "phone": "+91 94909 57553",
      "role": "1/70 land act enforcement, checking non-tribal encroachments, RoFR titles."
    },
    "anm": {
      "name": "Smt. S. Lakshmi Devi, ANM",
      "phone": "+91 94909 57554",
      "role": "PHC liaison, student medical records, screening for sickle cell anemia."
    },
    "mahilaPolice": {
      "name": "Kum. T. Pushpa",
      "phone": "+91 94909 57555",
      "role": "Hostel security, Disha helpline coordination, student transit safety."
    }
  },
  {
    "code": "GS-KOY-02",
    "name": "Downuru Grama Sachivalayam",
    "mandal": "Koyyuru",
    "headquarter": "Downuru",
    "population": "3,600",
    "households": "800",
    "mappedVillages": [
      "Downuru",
      "Kakarapadu",
      "Chittempadu",
      "Golugonda Border",
      "Budaralla",
      "Singavaram"
    ],
    "wed": {
      "name": "Sri G. Rambabu",
      "phone": "+91 94909 57561",
      "email": "wed-downuru@ap.gov.in",
      "role": "Welfare scheme disbursement, tribal residential school attendance tracking, Vasathi Deevena."
    },
    "ps": {
      "name": "Sri P. Venkatesh",
      "phone": "+91 94909 57562",
      "role": "Drinking water borewell repairs, village drain cleaning, sanitation oversight."
    },
    "vro": {
      "name": "Sri B. Jagannadha Rao",
      "phone": "+91 94909 57563",
      "role": "Plains-agency border land surveys, verifying resident tribal certificates."
    },
    "anm": {
      "name": "Smt. K. Parvathi, ANM",
      "phone": "+91 94909 57564",
      "role": "Village clinic operations, anti-malaria spraying, routine immunization."
    },
    "mahilaPolice": {
      "name": "Kum. M. Swarna",
      "phone": "+91 94909 57565",
      "role": "Child welfare vigilance, prevention of child marriages, student helpline."
    }
  },
  {
    "code": "GS-KOY-03",
    "name": "Mampa Grama Sachivalayam",
    "mandal": "Koyyuru",
    "headquarter": "Mampa",
    "population": "3,150",
    "households": "700",
    "mappedVillages": [
      "Mampa",
      "Revallu",
      "Kinigarthi",
      "Sarabhannapalem",
      "Kondagokira",
      "Pedapadu"
    ],
    "wed": {
      "name": "Sri S. Satyanarayana",
      "phone": "+91 94909 57571",
      "email": "wed-mampa@ap.gov.in",
      "role": "Daily biometric attendance audit, Vasathi Deevena lodging confirmation, school dropouts prevention."
    },
    "ps": {
      "name": "Sri Ch. Apparao",
      "phone": "+91 94909 57572",
      "role": "Panchayat water pipelines, sanitation drives, village infrastructure."
    },
    "vro": {
      "name": "Sri M. Ramakrishna",
      "phone": "+91 94909 57573",
      "role": "RoFR individual and community forest rights deeds, revenue certifications."
    },
    "anm": {
      "name": "Smt. R. Gowri, ANM",
      "phone": "+91 94909 57574",
      "role": "Maternal and child care, adolescent health education, seasonal flu testing."
    },
    "mahilaPolice": {
      "name": "Kum. V. Kamala",
      "phone": "+91 94909 57575",
      "role": "Community policing, girl student support, monitoring remote village pathways."
    }
  },
  {
    "code": "GS-KOY-04",
    "name": "Rajendrapalem Grama Sachivalayam",
    "mandal": "Koyyuru",
    "headquarter": "Rajendrapalem",
    "population": "2,870",
    "households": "640",
    "mappedVillages": [
      "Rajendrapalem",
      "Bandaveedhi",
      "Singavaram",
      "Peda Sarada",
      "Veeravaram",
      "Ramannapalem"
    ],
    "wed": {
      "name": "Sri T. Appala Swamy",
      "phone": "+91 94909 57581",
      "email": "wed-rajendrapalem@ap.gov.in",
      "role": "Hostel student biometric audit, verifying scholarship claims, student retention campaigns."
    },
    "ps": {
      "name": "Sri K. Govinda Rao",
      "phone": "+91 94909 57582",
      "role": "Panchayat civic maintenance, water pipelines, sanitation drives."
    },
    "vro": {
      "name": "Sri D. Suri Babu",
      "phone": "+91 94909 57583",
      "role": "Forest land survey, revenue adangals, issuing community certificates."
    },
    "anm": {
      "name": "Smt. G. Satyavathi, ANM",
      "phone": "+91 94909 57584",
      "role": "Village clinic primary care, anti-malaria drives, nutritional support."
    },
    "mahilaPolice": {
      "name": "Kum. S. Uma",
      "phone": "+91 94909 57585",
      "role": "Safety of tribal girls, anti-child marriage vigilance, community counseling."
    }
  }
];
}


function openPublicDirectory() {
  document.getElementById("loginPage")?.classList.add("hidden");
  document.getElementById("appContainer")?.classList.remove("hidden");
  
  // Set up public guest shell
  const teacherNav = document.getElementById("teacherNav");
  const studentNav = document.getElementById("studentNav");
  if (teacherNav) teacherNav.classList.add("hidden");
  if (studentNav) studentNav.classList.remove("hidden");

  const sidebarRolePill = document.getElementById("sidebarRolePill");
  if (sidebarRolePill) sidebarRolePill.textContent = "Public Access";
  const sidebarAvatar = document.getElementById("sidebarAvatar");
  if (sidebarAvatar) sidebarAvatar.textContent = "🏛️";
  const sidebarUserName = document.getElementById("sidebarUserName");
  if (sidebarUserName) sidebarUserName.textContent = "Public Citizen / Guest";
  const sidebarUserSub = document.getElementById("sidebarUserSub");
  if (sidebarUserSub) sidebarUserSub.textContent = "ASR District Administration (2026)";
  const topbarRoleBadge = document.getElementById("roleBadgeText");
  if (topbarRoleBadge) topbarRoleBadge.textContent = "Public Directory";

  navigateTo("asr-directory");
}


function getFallbackStudents() {
  return [
  {
    "rollNumber": "1",
    "name": "Ch. SHIVA RAJ",
    "email": "shiva.raj1@college.edu",
    "phone": "+91 9810012345",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-02-11",
    "bloodGroup": "A+",
    "fatherName": "Mr. Ch. Narayana",
    "parentContact": "+91 9420023456",
    "village": "Visakhapatnam, AP",
    "bankAccount": "SBIN0045601",
    "aadhaar": "XXXX-XXXX-1201",
    "password": "student123"
  },
  {
    "rollNumber": "2",
    "name": "B. MANOJ KUMAR",
    "email": "manoj.kumar2@college.edu",
    "phone": "+91 9810024690",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-03-12",
    "bloodGroup": "B+",
    "fatherName": "Mr. B. Narayana",
    "parentContact": "+91 9420046912",
    "village": "Vijayawada, AP",
    "bankAccount": "SBIN0045602",
    "aadhaar": "XXXX-XXXX-1202",
    "password": "student123"
  },
  {
    "rollNumber": "3",
    "name": "K. H. JANARDAN PADAL",
    "email": "h..janardan.pad3@college.edu",
    "phone": "+91 9810037035",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "06/10/2026",
    "dob": "2005-04-13",
    "bloodGroup": "O+",
    "fatherName": "Mr. K. Narayana",
    "parentContact": "+91 9420070368",
    "village": "Guntur, AP",
    "bankAccount": "SBIN0045603",
    "aadhaar": "XXXX-XXXX-1203",
    "password": "student123"
  },
  {
    "rollNumber": "4",
    "name": "V. PUNDARIKAKSHA",
    "email": "pundarikaksha4@college.edu",
    "phone": "+91 9810049380",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-05-14",
    "bloodGroup": "AB+",
    "fatherName": "Mr. V. Narayana",
    "parentContact": "+91 9420093824",
    "village": "Kakinada, AP",
    "bankAccount": "SBIN0045604",
    "aadhaar": "XXXX-XXXX-1204",
    "password": "student123"
  },
  {
    "rollNumber": "5",
    "name": "M. RAMU",
    "email": "ramu5@college.edu",
    "phone": "+91 9810061725",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-06-15",
    "bloodGroup": "A-",
    "fatherName": "Mr. M. Narayana",
    "parentContact": "+91 9420117280",
    "village": "Rajahmundry, AP",
    "bankAccount": "SBIN0045605",
    "aadhaar": "XXXX-XXXX-1205",
    "password": "student123"
  },
  {
    "rollNumber": "6",
    "name": "A. VENKATA RAMANA",
    "email": "venkata.ramana6@college.edu",
    "phone": "+91 9810074070",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-07-16",
    "bloodGroup": "B-",
    "fatherName": "Mr. A. Narayana",
    "parentContact": "+91 9420140736",
    "village": "Tirupati, AP",
    "bankAccount": "SBIN0045606",
    "aadhaar": "XXXX-XXXX-1206",
    "password": "student123"
  },
  {
    "rollNumber": "7",
    "name": "K. LOKESH KUMAR",
    "email": "lokesh.kumar7@college.edu",
    "phone": "+91 9810086415",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "06/10/2026",
    "dob": "2005-08-17",
    "bloodGroup": "O-",
    "fatherName": "Mr. K. Narayana",
    "parentContact": "+91 9420164192",
    "village": "Nellore, AP",
    "bankAccount": "SBIN0045607",
    "aadhaar": "XXXX-XXXX-1207",
    "password": "student123"
  },
  {
    "rollNumber": "8",
    "name": "M. JOHAN",
    "email": "johan8@college.edu",
    "phone": "+91 9810098760",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "06/10/2026",
    "dob": "2005-09-18",
    "bloodGroup": "A+",
    "fatherName": "Mr. M. Narayana",
    "parentContact": "+91 9420187648",
    "village": "Visakhapatnam, AP",
    "bankAccount": "SBIN0045608",
    "aadhaar": "XXXX-XXXX-1208",
    "password": "student123"
  },
  {
    "rollNumber": "9",
    "name": "J. DILIP KUMAR",
    "email": "dilip.kumar9@college.edu",
    "phone": "+91 9810111105",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-01-19",
    "bloodGroup": "B+",
    "fatherName": "Mr. J. Narayana",
    "parentContact": "+91 9420211104",
    "village": "Vijayawada, AP",
    "bankAccount": "SBIN0045609",
    "aadhaar": "XXXX-XXXX-1209",
    "password": "student123"
  },
  {
    "rollNumber": "10",
    "name": "Ch. NAGENDRA",
    "email": "nagendra10@college.edu",
    "phone": "+91 9810123450",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "06/10/2026",
    "dob": "2005-02-20",
    "bloodGroup": "O+",
    "fatherName": "Mr. Ch. Narayana",
    "parentContact": "+91 9420234560",
    "village": "Guntur, AP",
    "bankAccount": "SBIN0045610",
    "aadhaar": "XXXX-XXXX-1210",
    "password": "student123"
  },
  {
    "rollNumber": "11",
    "name": "M. GIRI PRASAD",
    "email": "giri.prasad11@college.edu",
    "phone": "+91 9810135795",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "06/10/2026",
    "dob": "2005-03-21",
    "bloodGroup": "AB+",
    "fatherName": "Mr. M. Narayana",
    "parentContact": "+91 9420258016",
    "village": "Kakinada, AP",
    "bankAccount": "SBIN0045611",
    "aadhaar": "XXXX-XXXX-1211",
    "password": "student123"
  },
  {
    "rollNumber": "12",
    "name": "V. BUCHI RAJU",
    "email": "buchi.raju12@college.edu",
    "phone": "+91 9810148140",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "06/10/2026",
    "dob": "2005-04-22",
    "bloodGroup": "A-",
    "fatherName": "Mr. V. Narayana",
    "parentContact": "+91 9420281472",
    "village": "Rajahmundry, AP",
    "bankAccount": "SBIN0045612",
    "aadhaar": "XXXX-XXXX-1212",
    "password": "student123"
  },
  {
    "rollNumber": "13",
    "name": "M. H. PRASAD",
    "email": "h..prasad13@college.edu",
    "phone": "+91 9810160485",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "06/10/2026",
    "dob": "2005-05-23",
    "bloodGroup": "B-",
    "fatherName": "Mr. M. Narayana",
    "parentContact": "+91 9420304928",
    "village": "Tirupati, AP",
    "bankAccount": "SBIN0045613",
    "aadhaar": "XXXX-XXXX-1213",
    "password": "student123"
  },
  {
    "rollNumber": "14",
    "name": "K. SHIVAJI",
    "email": "shivaji14@college.edu",
    "phone": "+91 9810172830",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-06-24",
    "bloodGroup": "O-",
    "fatherName": "Mr. K. Narayana",
    "parentContact": "+91 9420328384",
    "village": "Nellore, AP",
    "bankAccount": "SBIN0045614",
    "aadhaar": "XXXX-XXXX-1214",
    "password": "student123"
  },
  {
    "rollNumber": "15",
    "name": "T. SIVA KUMAR",
    "email": "siva.kumar15@college.edu",
    "phone": "+91 9810185175",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-07-25",
    "bloodGroup": "A+",
    "fatherName": "Mr. T. Narayana",
    "parentContact": "+91 9420351840",
    "village": "Visakhapatnam, AP",
    "bankAccount": "SBIN0045615",
    "aadhaar": "XXXX-XXXX-1215",
    "password": "student123"
  },
  {
    "rollNumber": "16",
    "name": "P. V. RAMESH",
    "email": "v..ramesh16@college.edu",
    "phone": "+91 9810197520",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-08-26",
    "bloodGroup": "B+",
    "fatherName": "Mr. P. Narayana",
    "parentContact": "+91 9420375296",
    "village": "Vijayawada, AP",
    "bankAccount": "SBIN0045616",
    "aadhaar": "XXXX-XXXX-1216",
    "password": "student123"
  },
  {
    "rollNumber": "17",
    "name": "S. DEVI CHARAN",
    "email": "devi.charan17@college.edu",
    "phone": "+91 9810209865",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "06/10/2026",
    "dob": "2005-09-27",
    "bloodGroup": "O+",
    "fatherName": "Mr. S. Narayana",
    "parentContact": "+91 9420398752",
    "village": "Guntur, AP",
    "bankAccount": "SBIN0045617",
    "aadhaar": "XXXX-XXXX-1217",
    "password": "student123"
  },
  {
    "rollNumber": "18",
    "name": "P. RAM BABU",
    "email": "ram.babu18@college.edu",
    "phone": "+91 9810222210",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-01-10",
    "bloodGroup": "AB+",
    "fatherName": "Mr. P. Narayana",
    "parentContact": "+91 9420422208",
    "village": "Kakinada, AP",
    "bankAccount": "SBIN0045618",
    "aadhaar": "XXXX-XXXX-1218",
    "password": "student123"
  },
  {
    "rollNumber": "19",
    "name": "V. SIMHADRI BABU",
    "email": "simhadri.babu19@college.edu",
    "phone": "+91 9810234555",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-02-11",
    "bloodGroup": "A-",
    "fatherName": "Mr. V. Narayana",
    "parentContact": "+91 9420445664",
    "village": "Rajahmundry, AP",
    "bankAccount": "SBIN0045619",
    "aadhaar": "XXXX-XXXX-1219",
    "password": "student123"
  },
  {
    "rollNumber": "20",
    "name": "M. S. MADHU KUMAR",
    "email": "s..madhu.kumar20@college.edu",
    "phone": "+91 9810246900",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-03-12",
    "bloodGroup": "B-",
    "fatherName": "Mr. M. Narayana",
    "parentContact": "+91 9420469120",
    "village": "Tirupati, AP",
    "bankAccount": "SBIN0045620",
    "aadhaar": "XXXX-XXXX-1220",
    "password": "student123"
  },
  {
    "rollNumber": "21",
    "name": "G. SOMESH KUMAR",
    "email": "somesh.kumar21@college.edu",
    "phone": "+91 9810259245",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-04-13",
    "bloodGroup": "O-",
    "fatherName": "Mr. G. Narayana",
    "parentContact": "+91 9420492576",
    "village": "Nellore, AP",
    "bankAccount": "SBIN0045621",
    "aadhaar": "XXXX-XXXX-1221",
    "password": "student123"
  },
  {
    "rollNumber": "22",
    "name": "T. TIRUPATI KUMAR",
    "email": "tirupati.kumar22@college.edu",
    "phone": "+91 9810271590",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-05-14",
    "bloodGroup": "A+",
    "fatherName": "Mr. T. Narayana",
    "parentContact": "+91 9420516032",
    "village": "Visakhapatnam, AP",
    "bankAccount": "SBIN0045622",
    "aadhaar": "XXXX-XXXX-1222",
    "password": "student123"
  },
  {
    "rollNumber": "23",
    "name": "P. SRAVAN",
    "email": "sravan23@college.edu",
    "phone": "+91 9810283935",
    "className": "B.Tech Computer Science",
    "section": "Section A",
    "joiningDate": "05/10/2026",
    "dob": "2005-06-15",
    "bloodGroup": "B+",
    "fatherName": "Mr. P. Narayana",
    "parentContact": "+91 9420539488",
    "village": "Vijayawada, AP",
    "bankAccount": "SBIN0045623",
    "aadhaar": "XXXX-XXXX-1223",
    "password": "student123"
  },
  {
    "rollNumber": "24",
    "name": "V. SANTOSH KUMAR",
    "email": "santosh.kumar24@college.edu",
    "phone": "+91 9810296280",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "05/10/2026",
    "dob": "2005-07-16",
    "bloodGroup": "O+",
    "fatherName": "Mr. V. Narayana",
    "parentContact": "+91 9420562944",
    "village": "Guntur, AP",
    "bankAccount": "SBIN0045624",
    "aadhaar": "XXXX-XXXX-1224",
    "password": "student123"
  },
  {
    "rollNumber": "25",
    "name": "P. GANESH",
    "email": "ganesh25@college.edu",
    "phone": "+91 9810308625",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "05/10/2026",
    "dob": "2005-08-17",
    "bloodGroup": "AB+",
    "fatherName": "Mr. P. Narayana",
    "parentContact": "+91 9420586400",
    "village": "Kakinada, AP",
    "bankAccount": "SBIN0045625",
    "aadhaar": "XXXX-XXXX-1225",
    "password": "student123"
  },
  {
    "rollNumber": "26",
    "name": "G. JAMAN DORA",
    "email": "jaman.dora26@college.edu",
    "phone": "+91 9810320970",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "06/10/2026",
    "dob": "2005-09-18",
    "bloodGroup": "A-",
    "fatherName": "Mr. G. Narayana",
    "parentContact": "+91 9420609856",
    "village": "Rajahmundry, AP",
    "bankAccount": "SBIN0045626",
    "aadhaar": "XXXX-XXXX-1226",
    "password": "student123"
  },
  {
    "rollNumber": "27",
    "name": "K. BALASUBRAMANYAM",
    "email": "balasubramanyam27@college.edu",
    "phone": "+91 9810333315",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "05/10/2026",
    "dob": "2005-01-19",
    "bloodGroup": "B-",
    "fatherName": "Mr. K. Narayana",
    "parentContact": "+91 9420633312",
    "village": "Tirupati, AP",
    "bankAccount": "SBIN0045627",
    "aadhaar": "XXXX-XXXX-1227",
    "password": "student123"
  },
  {
    "rollNumber": "28",
    "name": "M. VARAPRASAD",
    "email": "varaprasad28@college.edu",
    "phone": "+91 9810345660",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "06/10/2026",
    "dob": "2005-02-20",
    "bloodGroup": "O-",
    "fatherName": "Mr. M. Narayana",
    "parentContact": "+91 9420656768",
    "village": "Nellore, AP",
    "bankAccount": "SBIN0045628",
    "aadhaar": "XXXX-XXXX-1228",
    "password": "student123"
  },
  {
    "rollNumber": "29",
    "name": "K. KRISHNA BABU",
    "email": "krishna.babu29@college.edu",
    "phone": "+91 9810358005",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "07/10/2026",
    "dob": "2005-03-21",
    "bloodGroup": "A+",
    "fatherName": "Mr. K. Narayana",
    "parentContact": "+91 9420680224",
    "village": "Visakhapatnam, AP",
    "bankAccount": "SBIN0045629",
    "aadhaar": "XXXX-XXXX-1229",
    "password": "student123"
  },
  {
    "rollNumber": "30",
    "name": "V. Santosh kumar",
    "email": "santosh.kumar30@college.edu",
    "phone": "+91 9810370350",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "08/10/2026",
    "dob": "2005-04-22",
    "bloodGroup": "B+",
    "fatherName": "Mr. V. Narayana",
    "parentContact": "+91 9420703680",
    "village": "Vijayawada, AP",
    "bankAccount": "SBIN0045630",
    "aadhaar": "XXXX-XXXX-1230",
    "password": "student123"
  },
  {
    "rollNumber": "31",
    "name": "K. Bhanu prasad",
    "email": "bhanu.prasad31@college.edu",
    "phone": "+91 9810382695",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "08/10/2026",
    "dob": "2005-05-23",
    "bloodGroup": "O+",
    "fatherName": "Mr. K. Narayana",
    "parentContact": "+91 9420727136",
    "village": "Guntur, AP",
    "bankAccount": "SBIN0045631",
    "aadhaar": "XXXX-XXXX-1231",
    "password": "student123"
  },
  {
    "rollNumber": "32",
    "name": "P. Deva Prathap",
    "email": "deva.prathap32@college.edu",
    "phone": "+91 9810395040",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "08/10/2026",
    "dob": "2005-06-24",
    "bloodGroup": "AB+",
    "fatherName": "Mr. P. Narayana",
    "parentContact": "+91 9420750592",
    "village": "Kakinada, AP",
    "bankAccount": "SBIN0045632",
    "aadhaar": "XXXX-XXXX-1232",
    "password": "student123"
  },
  {
    "rollNumber": "33",
    "name": "S. Ganesh",
    "email": "ganesh33@college.edu",
    "phone": "+91 9810407385",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "09/10/2026",
    "dob": "2005-07-25",
    "bloodGroup": "A-",
    "fatherName": "Mr. S. Narayana",
    "parentContact": "+91 9420774048",
    "village": "Rajahmundry, AP",
    "bankAccount": "SBIN0045633",
    "aadhaar": "XXXX-XXXX-1233",
    "password": "student123"
  },
  {
    "rollNumber": "34",
    "name": "K. Harshan kumar",
    "email": "harshan.kumar34@college.edu",
    "phone": "+91 9810419730",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "13/10/2026",
    "dob": "2005-08-26",
    "bloodGroup": "B-",
    "fatherName": "Mr. K. Narayana",
    "parentContact": "+91 9420797504",
    "village": "Tirupati, AP",
    "bankAccount": "SBIN0045634",
    "aadhaar": "XXXX-XXXX-1234",
    "password": "student123"
  },
  {
    "rollNumber": "35",
    "name": "K. Srinu",
    "email": "srinu35@college.edu",
    "phone": "+91 9810432075",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "13/10/2026",
    "dob": "2005-09-27",
    "bloodGroup": "O-",
    "fatherName": "Mr. K. Narayana",
    "parentContact": "+91 9420820960",
    "village": "Nellore, AP",
    "bankAccount": "SBIN0045635",
    "aadhaar": "XXXX-XXXX-1235",
    "password": "student123"
  },
  {
    "rollNumber": "36",
    "name": "M. Sankara Rao",
    "email": "sankara.rao36@college.edu",
    "phone": "+91 9810444420",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "16/10/2026",
    "dob": "2005-01-10",
    "bloodGroup": "A+",
    "fatherName": "Mr. M. Narayana",
    "parentContact": "+91 9420844416",
    "village": "Visakhapatnam, AP",
    "bankAccount": "SBIN0045636",
    "aadhaar": "XXXX-XXXX-1236",
    "password": "student123"
  },
  {
    "rollNumber": "37",
    "name": "Ch. Gowri prasad Babu",
    "email": "gowri.prasad.ba37@college.edu",
    "phone": "+91 9810456765",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "21/10/2026",
    "dob": "2005-02-11",
    "bloodGroup": "B+",
    "fatherName": "Mr. Ch. Narayana",
    "parentContact": "+91 9420867872",
    "village": "Vijayawada, AP",
    "bankAccount": "SBIN0045637",
    "aadhaar": "XXXX-XXXX-1237",
    "password": "student123"
  },
  {
    "rollNumber": "38",
    "name": "K. Muddu krishna",
    "email": "muddu.krishna38@college.edu",
    "phone": "+91 9810469110",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "22/10/2026",
    "dob": "2005-03-12",
    "bloodGroup": "O+",
    "fatherName": "Mr. K. Narayana",
    "parentContact": "+91 9420891328",
    "village": "Guntur, AP",
    "bankAccount": "SBIN0045638",
    "aadhaar": "XXXX-XXXX-1238",
    "password": "student123"
  },
  {
    "rollNumber": "39",
    "name": "G. Arunachalam",
    "email": "arunachalam39@college.edu",
    "phone": "+91 9810481455",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "22/10/2026",
    "dob": "2005-04-13",
    "bloodGroup": "AB+",
    "fatherName": "Mr. G. Narayana",
    "parentContact": "+91 9420914784",
    "village": "Kakinada, AP",
    "bankAccount": "SBIN0045639",
    "aadhaar": "XXXX-XXXX-1239",
    "password": "student123"
  },
  {
    "rollNumber": "40",
    "name": "S. Suri Babu",
    "email": "suri.babu40@college.edu",
    "phone": "+91 9810493800",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "23/10/2026",
    "dob": "2005-05-14",
    "bloodGroup": "A-",
    "fatherName": "Mr. S. Narayana",
    "parentContact": "+91 9420938240",
    "village": "Rajahmundry, AP",
    "bankAccount": "SBIN0045640",
    "aadhaar": "XXXX-XXXX-1240",
    "password": "student123"
  },
  {
    "rollNumber": "41",
    "name": "V. Mahesh babu",
    "email": "mahesh.babu41@college.edu",
    "phone": "+91 9810506145",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "23/10/2026",
    "dob": "2005-06-15",
    "bloodGroup": "B-",
    "fatherName": "Mr. V. Narayana",
    "parentContact": "+91 9420961696",
    "village": "Tirupati, AP",
    "bankAccount": "SBIN0045641",
    "aadhaar": "XXXX-XXXX-1241",
    "password": "student123"
  },
  {
    "rollNumber": "42",
    "name": "P. Adivasu",
    "email": "adivasu42@college.edu",
    "phone": "+91 9810518490",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "24/10/2026",
    "dob": "2005-07-16",
    "bloodGroup": "O-",
    "fatherName": "Mr. P. Narayana",
    "parentContact": "+91 9420985152",
    "village": "Nellore, AP",
    "bankAccount": "SBIN0045642",
    "aadhaar": "XXXX-XXXX-1242",
    "password": "student123"
  },
  {
    "rollNumber": "43",
    "name": "K. Satya Sagar",
    "email": "satya.sagar43@college.edu",
    "phone": "+91 9810530835",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "26/10/2026",
    "dob": "2005-08-17",
    "bloodGroup": "A+",
    "fatherName": "Mr. K. Narayana",
    "parentContact": "+91 9421008608",
    "village": "Visakhapatnam, AP",
    "bankAccount": "SBIN0045643",
    "aadhaar": "XXXX-XXXX-1243",
    "password": "student123"
  },
  {
    "rollNumber": "44",
    "name": "T. Dhamesh",
    "email": "dhamesh44@college.edu",
    "phone": "+91 9810543180",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "26/10/2026",
    "dob": "2005-09-18",
    "bloodGroup": "B+",
    "fatherName": "Mr. T. Narayana",
    "parentContact": "+91 9421032064",
    "village": "Vijayawada, AP",
    "bankAccount": "SBIN0045644",
    "aadhaar": "XXXX-XXXX-1244",
    "password": "student123"
  },
  {
    "rollNumber": "45",
    "name": "B. Balaraju",
    "email": "balaraju45@college.edu",
    "phone": "+91 9810555525",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "26/10/2026",
    "dob": "2005-01-19",
    "bloodGroup": "O+",
    "fatherName": "Mr. B. Narayana",
    "parentContact": "+91 9421055520",
    "village": "Guntur, AP",
    "bankAccount": "SBIN0045645",
    "aadhaar": "XXXX-XXXX-1245",
    "password": "student123"
  },
  {
    "rollNumber": "46",
    "name": "P. Jayaram",
    "email": "jayaram46@college.edu",
    "phone": "+91 9810567870",
    "className": "B.Tech Computer Science",
    "section": "Section B",
    "joiningDate": "26/10/2026",
    "dob": "2005-02-20",
    "bloodGroup": "AB+",
    "fatherName": "Mr. P. Narayana",
    "parentContact": "+91 9421078976",
    "village": "Kakinada, AP",
    "bankAccount": "SBIN0045646",
    "aadhaar": "XXXX-XXXX-1246",
    "password": "student123"
  }
];
}


// ========================================================
// UNIFIED PORTAL MODE SWITCHING & QUICK STUDENT SWITCHER
// ========================================================
function switchPortalMode(role) {
  const modeFac = document.getElementById("modeFaculty");
  const modeStud = document.getElementById("modeStudent");
  const modeAdm = document.getElementById("modeAdmin");
  const topbarRollWrap = document.getElementById("topbarRollWrap");
  const topbarStudentSelect = document.getElementById("topbarStudentSelect");
  const sidebarRbacLabel = document.getElementById("sidebarRbacRoleLabel");
  const topbarRbacBadge = document.getElementById("topbarRbacBadge");

  modeFac?.classList.remove("active");
  modeStud?.classList.remove("active");
  modeAdm?.classList.remove("active");

  if (role === "teacher") {
    currentUser = {
      role: "teacher",
      username: "teacher",
      displayName: "Prof. R. V. Sharma",
      designation: "APO (Education) • ITDA Paderu"
    };
    modeFac?.classList.add("active");
    if (topbarRollWrap) topbarRollWrap.style.display = "none";
    if (sidebarRbacLabel) sidebarRbacLabel.textContent = "RBAC: Faculty";
    if (topbarRbacBadge) topbarRbacBadge.textContent = "Role: Faculty";
    saveToStorage();
    setupUserShell();
    navigateTo("teacher-dashboard");
    toast("Switched to Faculty / Teacher Mode (Full Attendance Authority)", "info");
  } else if (role === "admin") {
    currentUser = {
      role: "admin",
      username: "admin",
      displayName: "Project Officer (PO - IAS Cadre)",
      designation: "ITDA Paderu • ASR District Administration"
    };
    modeAdm?.classList.add("active");
    if (topbarRollWrap) topbarRollWrap.style.display = "none";
    if (sidebarRbacLabel) sidebarRbacLabel.textContent = "RBAC: ITDA Admin";
    if (topbarRbacBadge) topbarRbacBadge.textContent = "Role: ITDA Admin";
    saveToStorage();
    setupUserShell();
    navigateTo("teacher-dashboard");
    toast("Switched to ITDA District Administration Mode (Full Audit Oversight)", "info");
  } else {
    // Default to student 1 or existing roll
    const defaultStudent = students[0] || getFallbackStudents()[0];
    currentUser = {
      role: "student",
      rollNumber: defaultStudent.rollNumber,
      displayName: defaultStudent.name,
      studentData: defaultStudent
    };
    modeStud?.classList.add("active");
    if (topbarRollWrap) topbarRollWrap.style.display = "inline-flex";
    if (topbarStudentSelect) {
      topbarStudentSelect.value = defaultStudent.rollNumber;
    }
    if (sidebarRbacLabel) sidebarRbacLabel.textContent = "RBAC: Student #" + defaultStudent.rollNumber;
    if (topbarRbacBadge) topbarRbacBadge.textContent = "Roll #" + defaultStudent.rollNumber;
    saveToStorage();
    setupUserShell();
    navigateTo("student-dashboard");
    toast("Activated Student Roll-Based Access: #" + defaultStudent.rollNumber + " " + defaultStudent.name, "info");
  }
}

function switchToSpecificStudent(rollNumber) {
  if (!rollNumber) return;
  const found = students.find(s => String(s.rollNumber) === String(rollNumber));
  if (!found) return;

  currentUser = {
    role: "student",
    rollNumber: found.rollNumber,
    displayName: found.name,
    studentData: found
  };
  saveToStorage();
  setupUserShell();
  navigateTo("student-dashboard");
  toast("Switched view to Student: " + found.name + " (#" + found.rollNumber + ")", "info");
}

function populateTopbarStudentDropdown() {
  const select = document.getElementById("topbarStudentSelect");
  if (!select) return;
  select.innerHTML = "";

  students.forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.rollNumber;
    opt.textContent = "Roll #" + s.rollNumber + " - " + s.name;
    if (currentUser && currentUser.role === "student" && String(currentUser.rollNumber) === String(s.rollNumber)) {
      opt.selected = true;
    }
    select.appendChild(opt);
  });
}


// ========================================================
// ROLE-BASED ACCESS CONTROL (RBAC) & PERMISSION ENGINE
// ========================================================
const RBAC_ROLES = {
  teacher: {
    id: "teacher",
    name: "Faculty / Teacher",
    badge: "👨‍🏫 Faculty Admin",
    defaultUser: {
      displayName: "Prof. R. V. Sharma",
      designation: "APO (Education) • ITDA Paderu",
      department: "Tribal Welfare Higher Education"
    },
    permissions: [
      "mark_attendance",
      "add_student",
      "edit_student",
      "delete_student",
      "approve_leave",
      "view_analytics",
      "export_reports",
      "view_directory",
      "manage_classes"
    ]
  },
  student: {
    id: "student",
    name: "Student (Roll-Based Access)",
    badge: "🎓 Student Access",
    permissions: [
      "view_own_attendance",
      "view_own_calendar",
      "view_own_subjects",
      "apply_leave",
      "view_own_profile",
      "view_directory"
    ]
  },
  admin: {
    id: "admin",
    name: "ITDA District Administration",
    badge: "🏛️ ITDA District Admin",
    defaultUser: {
      displayName: "Project Officer (PO - IAS Cadre)",
      designation: "ITDA Paderu • Alluri Sitharama Raju District",
      department: "District Administration & Tribal Welfare"
    },
    permissions: [
      "mark_attendance",
      "add_student",
      "edit_student",
      "delete_student",
      "approve_leave",
      "view_analytics",
      "export_reports",
      "view_directory",
      "manage_classes",
      "admin_audit",
      "manage_officers"
    ]
  }
};

function hasPermission(permissionName) {
  if (!currentUser) return false;
  const role = currentUser.role || "student";
  const roleConfig = RBAC_ROLES[role];
  if (!roleConfig) return false;
  return roleConfig.permissions.includes(permissionName);
}

function showRbacDenied(actionName, requiredRole = "Faculty / Administration") {
  const modal = document.getElementById("rbacDeniedModal");
  const msgEl = document.getElementById("rbacDeniedMessage");
  const curRoleEl = document.getElementById("rbacDeniedCurrentRole");
  const reqRoleEl = document.getElementById("rbacDeniedRequiredRole");

  const currentRoleName = currentUser ? (currentUser.role === "student" ? ("Student (Roll #" + currentUser.rollNumber + " - " + currentUser.displayName + ")") : RBAC_ROLES[currentUser.role]?.name) : "Guest";

  if (msgEl) {
    msgEl.textContent = 'Access Restricted: You attempted to "' + actionName + '". Under Role-Based Access Control (RBAC), your current role does not have authorization for this operation.';
  }
  if (curRoleEl) curRoleEl.textContent = currentRoleName;
  if (reqRoleEl) reqRoleEl.textContent = requiredRole;

  if (modal) {
    modal.showModal();
  } else {
    toast('Access Denied (403): "' + actionName + '" requires ' + requiredRole + ' privileges.', 'danger');
  }
}

function closeRbacDeniedModal() {
  const modal = document.getElementById("rbacDeniedModal");
  if (modal) modal.close();
}

function openRbacModal() {
  const modal = document.getElementById("rbacModal");
  if (!modal) return;

  // Sync active user details
  const nameEl = document.getElementById("rbacCurrentUserName");
  const roleEl = document.getElementById("rbacCurrentUserRole");
  const badgeEl = document.getElementById("rbacCurrentBadge");
  const sLabel = document.getElementById("sidebarRbacRoleLabel");
  const tBadge = document.getElementById("topbarRbacBadge");

  const role = currentUser ? currentUser.role : "teacher";
  const roleConfig = RBAC_ROLES[role] || RBAC_ROLES.teacher;

  if (nameEl) nameEl.textContent = currentUser ? currentUser.displayName : "Faculty Admin";
  if (roleEl) {
    if (role === "student") {
      roleEl.textContent = "Roll #" + currentUser.rollNumber + " • " + (currentUser.studentData?.branch || "B.Tech CS") + " • Village: " + (currentUser.studentData?.village || "ASR Agency");
    } else {
      roleEl.textContent = currentUser?.designation || roleConfig.name;
    }
  }
  if (badgeEl) badgeEl.textContent = roleConfig.badge;

  // Highlight active role tile
  document.querySelectorAll(".rbac-role-tile").forEach(t => t.classList.remove("active-role"));
  if (role === "teacher") document.getElementById("tileFaculty")?.classList.add("active-role");
  else if (role === "student") document.getElementById("tileStudent")?.classList.add("active-role");
  else if (role === "admin") document.getElementById("tileAdmin")?.classList.add("active-role");

  // Populate student select in RBAC modal
  const rbacSel = document.getElementById("rbacStudentSelect");
  if (rbacSel) {
    rbacSel.innerHTML = "";
    students.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s.rollNumber;
      opt.textContent = "Roll #" + s.rollNumber + " - " + s.name + " (" + (s.village || "Agency") + ")";
      if (role === "student" && String(currentUser?.rollNumber) === String(s.rollNumber)) {
        opt.selected = true;
      }
      rbacSel.appendChild(opt);
    });
  }

  modal.showModal();
}

function closeRbacModal() {
  const modal = document.getElementById("rbacModal");
  if (modal) modal.close();
}

function activateStudentFromRbac() {
  const rbacSel = document.getElementById("rbacStudentSelect");
  const roll = rbacSel ? rbacSel.value : 1;
  switchToSpecificStudent(roll);
  closeRbacModal();
}


// ========================================================
// AUTOMATIC PORTAL INITIALIZATION ON LOAD
// ========================================================
if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initApp().catch(err => console.error("initApp error:", err));
    });
  } else {
    initApp().catch(err => console.error("initApp error:", err));
  }
}


function populateStudentClassmatesTable() {
  const classmatesTbody = document.getElementById("studentClassmatesTableBody");
  if (!classmatesTbody) return;
  classmatesTbody.innerHTML = "";

  const today = todayDateString();
  const todayRec = attendance[today] || {};
  const currentRoll = currentUser?.rollNumber;

  students.forEach(s => {
    const stat = getStudentAttendanceStats(s.rollNumber);
    const stToday = todayRec[s.rollNumber] || "unmarked";

    let chipClass = "safe";
    if (stat.percentage < 65) chipClass = "danger";
    else if (stat.percentage < 75) chipClass = "warning";

    let statusBadge = '<span class="badge badge-subtle">Unmarked</span>';
    if (stToday === "present") statusBadge = '<span class="badge badge-success">✓ Present</span>';
    else if (stToday === "absent") statusBadge = '<span class="badge badge-danger">✗ Absent</span>';
    else if (stToday === "late") statusBadge = '<span class="badge badge-warning">⏱ Late</span>';

    const isCurrentStudent = String(s.rollNumber) === String(currentRoll);
    const highlightStyle = isCurrentStudent ? 'background: #f0fdf4; border-left: 3px solid #10b981;' : '';

    const tr = document.createElement("tr");
    if (highlightStyle) tr.setAttribute("style", highlightStyle);
    tr.innerHTML = `
      <td><span class="user-avatar" style="width:28px; height:28px; font-size:11px;${isCurrentStudent ? 'background:#10b981; color:white;' : ''}">#${s.rollNumber}</span></td>
      <td>
        <strong style="color:var(--text-main);">${s.name}</strong>
        ${isCurrentStudent ? ' <span class="badge badge-success" style="font-size:10px;">YOU</span>' : ''}
      </td>
      <td><span style="font-size:12px; color:var(--text-body);">${s.fatherName ? 'Father: ' + s.fatherName + ' • ' : ''}${s.village || 'Paderu Agency'}</span></td>
      <td><span class="badge badge-subtle">${s.className || 'B.Tech CS'} (${s.section || 'Sec-A'})</span></td>
      <td><span class="percent-chip ${chipClass}">${stat.percentage}%</span></td>
      <td>${statusBadge}</td>
      <td style="text-align:center;">
        <button type="button" class="btn btn-sm btn-outline" onclick="openDossierModal('${s.rollNumber}')" title="View Student Attendance Dossier">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          <span>Dossier</span>
        </button>
      </td>
    `;
    classmatesTbody.appendChild(tr);
  });
}
