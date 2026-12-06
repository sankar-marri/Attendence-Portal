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
const STORAGE_SUBJECTS = "attendance_subjects_v2";
const STORAGE_MARKS = "attendance_marks_v2";
const STORAGE_TOPPERS = "attendance_toppers_v2";
const STORAGE_SITE_CONFIG = "itda_site_config_v2";
const STORAGE_OFFICERS = "asr_officers_v2";
const STORAGE_SACHIVALAYAMS = "asr_sachivalayams_v2";
const STORAGE_DIR_UPDATES = "asr_directory_updates_v2";
const STORAGE_ATT_DELEGATION = "attendance_admin_delegation_v2";
const STORAGE_PARENT_CHATS = "parent_faculty_conversations_v2";
const STORAGE_REFERRALS = "itda_student_referrals_v2";

// Admin / Faculty Credentials
const FACULTY_CREDS = [
  { username: "teacher", password: "teach123", name: "Prof. R. V. Sharma", role: "APO (Education) • ITDA Paderu" },
  { username: "admin", password: "admin123", name: "Project Officer (I/C)", role: "ITDA Paderu • ASR District" }
];

// Default ITDA Site Config
const DEFAULT_SITE_CONFIG = {
  primaryColor: "#4f46e5",
  bgColor: "#f8fafc",
  themeMode: "light",
  sidebarTheme: "light",
  fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  fontSize: "14px",
  sidebarPos: "left",
  layoutDensity: "standard",
  cardRadius: "16px",
  bgImage: "",
  cardBgColor: "#ffffff",
  cardBgStyle: "solid",
  cardBgImage: "",
  kpiLayout: "4-col",
  analyticsLayout: "2-col",
  splitLayout: "2-col",
  dashboardSectionOrder: ["banner", "toppers", "kpi", "analytics", "split", "roster"],
  dashboardHiddenSections: [],
  logoImage: "itda_emblem.png",
  bannerImage: "itda_logo.jpg",
  brandTitle: "ITDA Paderu",
  brandSub: "ASR District • 2026",
  tickerText: "\"AP's Largest Populated Paderu ITDA Facing Leadership Vacuum\" — Deccan Chronicle",
  showBanner: true,
  showToppers: true
};

// App State
let students = [];
let attendance = {}; // { 'YYYY-MM-DD': { 'roll': 'present' | 'absent' | 'late' } }
let leaves = [];
let subjects = [];
let marks = {}; // { [rollNumber]: { [subjectCode]: { internal: number, external: number } } }
let toppers = [];
let siteConfig = { ...DEFAULT_SITE_CONFIG };
let asrOfficers = [];
let asrSachivalayams = [];
let dirUpdates = [];
let parentConversations = [];
let studentReferrals = [];
let activeReferralAdmissionId = null;
let attendanceDelegation = { approvedByTeacher: false, approvedByName: "", approvedAt: "", reason: "" };
let officerDraftPhoto = "";
let dirUpdateDraftMedia = "";
let currentDirectoryView = "officers";
let selectedDirectoryLevel = "ALL";
let selectedDirectoryMandal = "ALL";
let currentUser = null; // { role: 'teacher' | 'student', data: ... }
let activeLoginTab = "teacher";
let pendingRoleAuthTarget = null;
const studentMediaDraft = {
  admission: { photo: "", documentPdf: null },
  edit: { photo: "", documentPdf: null }
};
const activeCameraStreams = {
  admission: null,
  edit: null
};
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

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Local Storage Wrappers
function saveToStorage() {
  try {
    localStorage.setItem(STORAGE_STUDENTS, JSON.stringify(students));
    localStorage.setItem(STORAGE_ATTENDANCE, JSON.stringify(attendance));
    localStorage.setItem(STORAGE_LEAVES, JSON.stringify(leaves));
    localStorage.setItem(STORAGE_SUBJECTS, JSON.stringify(subjects));
    localStorage.setItem(STORAGE_MARKS, JSON.stringify(marks));
    localStorage.setItem(STORAGE_TOPPERS, JSON.stringify(toppers));
    localStorage.setItem(STORAGE_SITE_CONFIG, JSON.stringify(siteConfig));
    if (Array.isArray(asrOfficers) && asrOfficers.length > 0) {
      localStorage.setItem(STORAGE_OFFICERS, JSON.stringify(asrOfficers));
    }
    if (Array.isArray(asrSachivalayams) && asrSachivalayams.length > 0) {
      localStorage.setItem(STORAGE_SACHIVALAYAMS, JSON.stringify(asrSachivalayams));
    }
    localStorage.setItem(STORAGE_DIR_UPDATES, JSON.stringify(dirUpdates));
    localStorage.setItem(STORAGE_ATT_DELEGATION, JSON.stringify(attendanceDelegation));
    localStorage.setItem(STORAGE_PARENT_CHATS, JSON.stringify(parentConversations));
    localStorage.setItem(STORAGE_REFERRALS, JSON.stringify(studentReferrals));
    if (currentUser) {
      localStorage.setItem(STORAGE_SESSION, JSON.stringify(currentUser));
    }
    return true;
  } catch (e) {
    console.error("Storage save failed:", e);
    toast("Storage limit exceeded! Try a smaller photo or PDF attachment.", "danger");
    return false;
  }
}

function loadFromStorage() {
  try {
    const s = localStorage.getItem(STORAGE_STUDENTS);
    const a = localStorage.getItem(STORAGE_ATTENDANCE);
    const l = localStorage.getItem(STORAGE_LEAVES);
    const sess = localStorage.getItem(STORAGE_SESSION);
    const sub = localStorage.getItem(STORAGE_SUBJECTS);
    const mk = localStorage.getItem(STORAGE_MARKS);
    const tp = localStorage.getItem(STORAGE_TOPPERS);
    const sc = localStorage.getItem(STORAGE_SITE_CONFIG);
    const off = localStorage.getItem(STORAGE_OFFICERS);
    const sac = localStorage.getItem(STORAGE_SACHIVALAYAMS);
    const upd = localStorage.getItem(STORAGE_DIR_UPDATES);
    const del = localStorage.getItem(STORAGE_ATT_DELEGATION);
    const pc = localStorage.getItem(STORAGE_PARENT_CHATS);
    const rf = localStorage.getItem(STORAGE_REFERRALS);

    if (s) {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed) && parsed.length >= 46) {
        students = parsed;
      }
    }
    if (a) attendance = JSON.parse(a);
    if (l) leaves = JSON.parse(l);
    if (sess) currentUser = JSON.parse(sess);
    if (sub) subjects = JSON.parse(sub);
    if (mk) marks = JSON.parse(mk);
    if (tp) toppers = JSON.parse(tp);
    if (sc) siteConfig = { ...DEFAULT_SITE_CONFIG, ...JSON.parse(sc) };
    if (off) asrOfficers = JSON.parse(off);
    if (sac) asrSachivalayams = JSON.parse(sac);
    if (upd) dirUpdates = JSON.parse(upd);
    if (del) attendanceDelegation = { approvedByTeacher: false, approvedByName: "", approvedAt: "", reason: "", ...JSON.parse(del) };
    if (pc) parentConversations = JSON.parse(pc);
    if (rf) studentReferrals = JSON.parse(rf);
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

  // Seed default Subjects, Marks & Toppers if empty
  if (!Array.isArray(subjects) || subjects.length === 0) {
    seedDefaultSubjects();
  }
  if (!marks || Object.keys(marks).length === 0) {
    seedDefaultMarks();
  }
  if (!Array.isArray(toppers) || toppers.length === 0) {
    seedDefaultToppers();
  }
  applySiteConfig();

  // Load ASR District Officers Directory only if not customized/saved in storage
  if (!Array.isArray(asrOfficers) || asrOfficers.length === 0) {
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
  }

  // Load ASR Grama Sachivalayams & Mapped Villages only if not customized/saved in storage
  if (!Array.isArray(asrSachivalayams) || asrSachivalayams.length === 0) {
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
  }

  if (!Array.isArray(dirUpdates) || dirUpdates.length === 0) {
    seedDefaultDirUpdates();
  }
  if (!Array.isArray(parentConversations) || parentConversations.length === 0) {
    seedDefaultParentConversations();
  }
  if (!Array.isArray(studentReferrals) || studentReferrals.length === 0) {
    seedDefaultReferrals();
  }

  saveToStorage();
  populateQuickStudentDropdown();
  populateQuickParentDropdown();

  // Pre-render directory so directory cards exist immediately
  renderAsrDirectory();
  populateTopbarStudentDropdown();

  // Require authentication when no valid active session exists
  if (currentUser && currentUser.role) {
    restoreSession();
  } else {
    currentUser = null;
    document.getElementById("appContainer")?.classList.add("hidden");
    document.getElementById("loginPage")?.classList.remove("hidden");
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

  // Ensure active webcam streams stop if modal is closed via Escape or backdrop
  document.getElementById("newStudentModal")?.addEventListener("close", () => stopStudentCamera("admission"));
  document.getElementById("editStudentModal")?.addEventListener("close", () => stopStudentCamera("edit"));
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

function populateQuickParentDropdown() {
  const dropdown = document.getElementById("quickParentDropdown");
  if (!dropdown) return;
  dropdown.innerHTML = '<option value="">-- Choose Child to Quick Fill Parent Login --</option>';
  students.slice(0, 15).forEach(s => {
    const opt = document.createElement("option");
    opt.value = s.rollNumber;
    opt.textContent = `Parent of Roll #${s.rollNumber} - ${s.name} (${s.fatherName || "Guardian"})`;
    dropdown.appendChild(opt);
  });
}

function selectDemoParentStudent(roll) {
  if (!roll) return;
  const rollInput = document.getElementById("parentRollInput");
  const passInput = document.getElementById("parentPassInput");
  if (rollInput) rollInput.value = roll;
  if (passInput) passInput.value = "parent123";
}

// ========================================================
// AUTHENTICATION & ROLE SWITCHING (RBAC)
// ========================================================
function switchLoginRole(role) {
  activeLoginTab = role;
  const tabTeacher = document.getElementById("tabTeacher");
  const tabStudent = document.getElementById("tabStudent");
  const tabParent = document.getElementById("tabParent");
  const tabAdmin = document.getElementById("tabAdmin");
  const teacherForm = document.getElementById("teacherLoginForm");
  const studentForm = document.getElementById("studentLoginForm");
  const parentForm = document.getElementById("parentLoginForm");
  const errorMsg = document.getElementById("loginError");
  const submitBtn = document.getElementById("teacherLoginSubmitBtn");
  const demoHint = document.getElementById("teacherDemoHint");
  const userLabel = document.querySelector('label[for="teacherUser"]');

  if (errorMsg) errorMsg.textContent = "";

  tabTeacher?.classList.remove("active");
  tabStudent?.classList.remove("active");
  tabParent?.classList.remove("active");
  tabAdmin?.classList.remove("active");
  teacherForm?.classList.add("hidden");
  studentForm?.classList.add("hidden");
  parentForm?.classList.add("hidden");

  if (role === "teacher") {
    tabTeacher?.classList.add("active");
    teacherForm?.classList.remove("hidden");
    const uInput = document.getElementById("teacherUser");
    const pInput = document.getElementById("teacherPass");
    if (uInput) uInput.value = "teacher";
    if (pInput) pInput.value = "teach123";
    if (userLabel) userLabel.textContent = "Faculty Username";
    if (submitBtn) submitBtn.querySelector("span").textContent = "Sign In as Faculty";
    if (demoHint) demoHint.innerHTML = '<span>Demo Credentials:</span><code>teacher / teach123</code>';
  } else if (role === "admin") {
    tabAdmin?.classList.add("active");
    teacherForm?.classList.remove("hidden");
    const uInput = document.getElementById("teacherUser");
    const pInput = document.getElementById("teacherPass");
    if (uInput) uInput.value = "admin";
    if (pInput) pInput.value = "admin123";
    if (userLabel) userLabel.textContent = "ITDA Admin Username";
    if (submitBtn) submitBtn.querySelector("span").textContent = "Sign In as ITDA Admin";
    if (demoHint) demoHint.innerHTML = '<span>Demo Credentials:</span><code>admin / admin123</code>';
  } else if (role === "parent") {
    tabParent?.classList.add("active");
    parentForm?.classList.remove("hidden");
  } else {
    tabStudent?.classList.add("active");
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

  const matchedRole = match.username === "admin" ? "admin" : "teacher";
  if (activeLoginTab === "admin" && matchedRole !== "admin") {
    if (errorMsg) errorMsg.textContent = "ITDA Admin tab requires ITDA Admin credentials (admin / admin123).";
    return;
  }
  if (activeLoginTab === "teacher" && matchedRole !== "teacher") {
    if (errorMsg) errorMsg.textContent = "Faculty tab requires Faculty credentials (teacher / teach123).";
    return;
  }

  currentUser = {
    role: matchedRole,
    username: match.username,
    displayName: match.name,
    designation: match.role,
    authenticatedAt: new Date().toISOString()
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

  // Check password against the student's portal password (default "student123")
  const validPass = student.password || "student123";
  if (password !== validPass) {
    if (errorMsg) errorMsg.textContent = "Incorrect password for Roll #" + student.rollNumber + ". Demo password is: student123";
    return;
  }

  currentUser = {
    role: "student",
    rollNumber: student.rollNumber,
    displayName: student.name,
    studentData: student,
    authenticatedAt: new Date().toISOString()
  };

  saveToStorage();
  loginSuccess();
}

function handleParentLogin(event) {
  event.preventDefault();
  const roll = document.getElementById("parentRollInput").value.trim();
  const password = document.getElementById("parentPassInput").value.trim();
  const errorMsg = document.getElementById("loginError");

  const student = students.find(s => String(s.rollNumber).toLowerCase() === roll.toLowerCase());
  if (!student) {
    if (errorMsg) errorMsg.textContent = `No child found with Roll Number "${roll}".`;
    return;
  }

  const validPass = student.parentPassword || "parent123";
  if (password !== validPass) {
    if (errorMsg) errorMsg.textContent = "Incorrect parent password for Roll #" + student.rollNumber + ". Demo password is: parent123";
    return;
  }

  currentUser = {
    role: "parent",
    rollNumber: student.rollNumber,
    displayName: student.fatherName || ("Parent of " + student.name),
    childName: student.name,
    studentData: student,
    authenticatedAt: new Date().toISOString()
  };

  saveToStorage();
  loginSuccess();
}

function loginSuccess() {
  document.getElementById("loginPage").classList.add("hidden");
  document.getElementById("appContainer").classList.remove("hidden");

  setupUserShell();
  populateTopbarStudentDropdown();

  if (currentUser.role === "teacher" || currentUser.role === "admin") {
    navigateTo("teacher-dashboard");
    toast(`Welcome, ${currentUser.displayName}!`, "success");
  } else if (currentUser.role === "parent") {
    navigateTo("parent-dashboard");
    toast(`Welcome, ${currentUser.displayName} (Parent of Roll #${currentUser.rollNumber})!`, "success");
  } else if (currentUser.role === "guest") {
    navigateTo("asr-directory");
    toast("Viewing ASR District Public Directory (Read-Only).", "info");
  } else {
    navigateTo("student-dashboard");
    toast(`Welcome back, ${currentUser.displayName}!`, "success");
  }
}

function restoreSession() {
  document.getElementById("loginPage").classList.add("hidden");
  document.getElementById("appContainer").classList.remove("hidden");
  setupUserShell();
  populateTopbarStudentDropdown();

  if (currentUser.role === "teacher" || currentUser.role === "admin") {
    navigateTo("teacher-dashboard");
  } else if (currentUser.role === "parent") {
    const freshData = students.find(s => String(s.rollNumber) === String(currentUser.rollNumber));
    if (freshData) currentUser.studentData = freshData;
    navigateTo("parent-dashboard");
  } else if (currentUser.role === "guest") {
    navigateTo("asr-directory");
  } else {
    // Refresh student data in case it was edited by teacher
    const freshData = students.find(s => String(s.rollNumber) === String(currentUser.rollNumber));
    if (freshData) currentUser.studentData = freshData;
    navigateTo("student-dashboard");
  }
}

function setupUserShell() {
  const teacherNav = document.getElementById("teacherNav");
  const studentNav = document.getElementById("studentNav");
  const parentNav = document.getElementById("parentNav");
  const sidebarAvatar = document.getElementById("sidebarAvatar");
  const sidebarUserName = document.getElementById("sidebarUserName");
  const sidebarUserSub = document.getElementById("sidebarUserSub");
  const sidebarRolePill = document.getElementById("sidebarRolePill");
  const topbarRoleBadge = document.getElementById("roleBadgeText");
  const teacherTopbarActions = document.getElementById("teacherTopbarActions");

  const modeFac = document.getElementById("modeFaculty");
  const modeStud = document.getElementById("modeStudent");
  const modePar = document.getElementById("modeParent");
  const modeAdm = document.getElementById("modeAdmin");
  const modeSwitcher = document.getElementById("topbarModeSwitcher");
  const modeStudentLabel = document.getElementById("modeStudentLabel");
  const modeParentLabel = document.getElementById("modeParentLabel");
  const topbarRollWrap = document.getElementById("topbarRollWrap");
  const topbarStudentSelect = document.getElementById("topbarStudentSelect");
  const sidebarRbacLabel = document.getElementById("sidebarRbacRoleLabel");
  const topbarRbacBadge = document.getElementById("topbarRbacBadge");
  const sidebarRbacBtn = document.getElementById("sidebarRbacBtn");
  const topbarRbacBtn = document.getElementById("topbarRbacBtn");

  const navItdaControlBtn = document.getElementById("navItdaControlBtn");
  const navTakeAttendanceBtn = document.getElementById("navTakeAttendanceBtn");
  const teacherToppersManageBtn = document.getElementById("teacherToppersManageBtn");
  const dirAddBtn = document.getElementById("directoryAddStudentBtn");
  const dirReferBtn = document.getElementById("directoryReferStudentBtn");
  const dirExportBtn = document.getElementById("directoryExportCsvBtn");
  const itdaDirAdminControls = document.getElementById("itdaDirAdminControls");
  const teacherTopbarAddBtn = document.getElementById("teacherTopbarAddBtn");
  const adminTopbarReferBtn = document.getElementById("adminTopbarReferBtn");
  const dashNewAdmissionBtn = document.getElementById("dashNewAdmissionBtn");
  const dashTakeAttendanceBtn = document.getElementById("dashTakeAttendanceBtn");
  const dashReferStudentBtn = document.getElementById("dashReferStudentBtn");
  const dashDonutMarkAttBtn = document.getElementById("dashDonutMarkAttBtn");
  const dashRosterMarkAttBtn = document.getElementById("dashRosterMarkAttBtn");

  if (!currentUser) return;

  if (itdaDirAdminControls) {
    itdaDirAdminControls.classList.toggle("hidden", currentUser.role !== "admin");
  }

  const adminDashBar = document.getElementById("adminDashCustomizerBar");
  const adminDashDrawer = document.getElementById("adminDashCustomizerDrawer");
  if (adminDashBar) {
    adminDashBar.classList.toggle("hidden", currentUser.role !== "admin");
  }
  if (adminDashDrawer && currentUser.role !== "admin") {
    adminDashDrawer.classList.add("hidden");
  }

  // Isolate topbar session badge to ONLY the authenticated role
  modeSwitcher?.classList.remove("hidden");
  modeFac?.classList.add("hidden");
  modeStud?.classList.add("hidden");
  modePar?.classList.add("hidden");
  modeAdm?.classList.add("hidden");
  parentNav?.classList.add("hidden");

  if (currentUser.role === "teacher" || currentUser.role === "admin") {
    sidebarRbacBtn?.classList.remove("hidden");
    topbarRbacBtn?.classList.remove("hidden");
    if (sidebarRbacBtn) sidebarRbacBtn.style.display = "";
    if (topbarRbacBtn) topbarRbacBtn.style.display = "";
    if (currentUser.role === "admin") {
      modeFac?.classList.remove("active");
      modeStud?.classList.remove("active");
      modePar?.classList.remove("active");
      modeAdm?.classList.remove("hidden");
      modeAdm?.classList.add("active");
      sidebarRolePill.textContent = "ITDA Admin";
      sidebarAvatar.textContent = "A";
      sidebarAvatar.style.background = "#6d28d9";
      topbarRoleBadge.textContent = "District Admin";
      if (sidebarRbacLabel) sidebarRbacLabel.textContent = "RBAC: ITDA Admin";
      if (topbarRbacBadge) topbarRbacBadge.textContent = "Role: ITDA Admin";
      navItdaControlBtn?.classList.remove("hidden");
      navTakeAttendanceBtn?.classList.add("hidden");
      teacherToppersManageBtn?.classList.remove("hidden");
      teacherTopbarAddBtn?.classList.add("hidden");
      adminTopbarReferBtn?.classList.remove("hidden");
      dashNewAdmissionBtn?.classList.add("hidden");
      dashTakeAttendanceBtn?.classList.add("hidden");
      dashReferStudentBtn?.classList.remove("hidden");
      dashDonutMarkAttBtn?.classList.add("hidden");
      dashRosterMarkAttBtn?.classList.add("hidden");
    } else {
      modeFac?.classList.remove("hidden");
      modeFac?.classList.add("active");
      modeStud?.classList.remove("active");
      modePar?.classList.remove("active");
      modeAdm?.classList.remove("active");
      sidebarRolePill.textContent = "Faculty";
      sidebarAvatar.textContent = "F";
      sidebarAvatar.style.background = "var(--primary)";
      topbarRoleBadge.textContent = "Faculty Admin";
      if (sidebarRbacLabel) sidebarRbacLabel.textContent = "RBAC: Faculty";
      if (topbarRbacBadge) topbarRbacBadge.textContent = "Role: Faculty";
      navItdaControlBtn?.classList.add("hidden");
      navTakeAttendanceBtn?.classList.remove("hidden");
      teacherToppersManageBtn?.classList.add("hidden");
      teacherTopbarAddBtn?.classList.remove("hidden");
      adminTopbarReferBtn?.classList.add("hidden");
      dashNewAdmissionBtn?.classList.remove("hidden");
      dashTakeAttendanceBtn?.classList.remove("hidden");
      dashReferStudentBtn?.classList.add("hidden");
      dashDonutMarkAttBtn?.classList.remove("hidden");
      dashRosterMarkAttBtn?.classList.remove("hidden");
    }
    if (topbarRollWrap) topbarRollWrap.style.display = "none";
    if (topbarStudentSelect) topbarStudentSelect.style.display = "none";
    teacherNav.classList.remove("hidden");
    studentNav.classList.add("hidden");
    dirAddBtn?.classList.toggle("hidden", currentUser.role === "admin");
    dirReferBtn?.classList.toggle("hidden", currentUser.role !== "admin");
    dirExportBtn?.classList.remove("hidden");
    sidebarUserName.textContent = currentUser.displayName;
    sidebarUserSub.textContent = currentUser.designation || "ITDA Paderu • ASR District";
    if (teacherTopbarActions) teacherTopbarActions.classList.remove("hidden");
    updatePendingLeavesBadge();
    updateParentMessagesBadge();
    updateReferralsBadge();
  } else if (currentUser.role === "parent") {
    sidebarRbacBtn?.classList.remove("hidden");
    topbarRbacBtn?.classList.remove("hidden");
    if (sidebarRbacBtn) sidebarRbacBtn.style.display = "";
    if (topbarRbacBtn) topbarRbacBtn.style.display = "";
    modeFac?.classList.remove("active");
    modeStud?.classList.remove("active");
    modeAdm?.classList.remove("active");
    modePar?.classList.remove("hidden");
    modePar?.classList.add("active");
    if (modeParentLabel) modeParentLabel.textContent = "👪 Parent (Roll #" + currentUser.rollNumber + ")";
    if (topbarRollWrap) topbarRollWrap.style.display = "none";
    if (topbarStudentSelect) topbarStudentSelect.style.display = "none";
    if (sidebarRbacLabel) sidebarRbacLabel.textContent = "RBAC: Parent #" + currentUser.rollNumber;
    if (topbarRbacBadge) topbarRbacBadge.textContent = "Role: Parent #" + currentUser.rollNumber;
    teacherNav.classList.add("hidden");
    studentNav.classList.add("hidden");
    parentNav?.classList.remove("hidden");
    navItdaControlBtn?.classList.add("hidden");
    dirAddBtn?.classList.add("hidden");
    dirReferBtn?.classList.add("hidden");
    dirExportBtn?.classList.add("hidden");
    sidebarRolePill.textContent = "Parent #" + currentUser.rollNumber;
    sidebarAvatar.textContent = "P";
    sidebarAvatar.style.background = "#0284c7";
    sidebarUserName.textContent = currentUser.displayName;
    sidebarUserSub.textContent = "Parent of Roll #" + currentUser.rollNumber + " • " + (currentUser.childName || "");
    topbarRoleBadge.textContent = "Parent #" + currentUser.rollNumber;
    if (teacherTopbarActions) teacherTopbarActions.classList.add("hidden");
  } else if (currentUser.role === "guest") {
    sidebarRbacBtn?.classList.remove("hidden");
    topbarRbacBtn?.classList.remove("hidden");
    if (sidebarRbacBtn) sidebarRbacBtn.style.display = "";
    if (topbarRbacBtn) topbarRbacBtn.style.display = "";
    modeSwitcher?.classList.add("hidden");
    modeFac?.classList.remove("active");
    modeStud?.classList.remove("active");
    modePar?.classList.remove("active");
    modeAdm?.classList.remove("active");
    if (topbarRollWrap) topbarRollWrap.style.display = "none";
    if (topbarStudentSelect) topbarStudentSelect.style.display = "none";
    teacherNav.classList.add("hidden");
    studentNav.classList.add("hidden");
    navItdaControlBtn?.classList.add("hidden");
    dirAddBtn?.classList.add("hidden");
    dirReferBtn?.classList.add("hidden");
    dirExportBtn?.classList.add("hidden");
    sidebarRolePill.textContent = "Public Access";
    sidebarAvatar.textContent = "🏛️";
    sidebarAvatar.style.background = "#047857";
    sidebarUserName.textContent = "Public Citizen / Guest";
    sidebarUserSub.textContent = "ASR District Administration (2026)";
    topbarRoleBadge.textContent = "Public Directory";
    if (sidebarRbacLabel) sidebarRbacLabel.textContent = "RBAC: Public Guest";
    if (topbarRbacBadge) topbarRbacBadge.textContent = "Role: Public Guest";
    if (teacherTopbarActions) teacherTopbarActions.classList.add("hidden");
  } else {
    modeFac?.classList.remove("active");
    modePar?.classList.remove("active");
    modeStud?.classList.remove("hidden");
    modeStud?.classList.add("active");
    modeAdm?.classList.remove("active");
    if (modeStudentLabel) modeStudentLabel.textContent = "🎓 Student (Roll #" + currentUser.rollNumber + ")";
    // Hide the all-students roll dropdown so logged-in student sees only their own specific session
    if (topbarRollWrap) topbarRollWrap.style.display = "none";
    if (topbarStudentSelect) {
      topbarStudentSelect.style.display = "none";
      topbarStudentSelect.value = currentUser.rollNumber;
    }
    if (sidebarRbacLabel) sidebarRbacLabel.textContent = "RBAC: Student #" + currentUser.rollNumber;
    if (topbarRbacBadge) topbarRbacBadge.textContent = "Role: Student #" + currentUser.rollNumber;
    // Keep Student Role badge visible so student can view their Role card (with RBAC Matrix hidden)
    sidebarRbacBtn?.classList.remove("hidden");
    topbarRbacBtn?.classList.remove("hidden");
    if (sidebarRbacBtn) sidebarRbacBtn.style.display = "";
    if (topbarRbacBtn) topbarRbacBtn.style.display = "";
    teacherNav.classList.add("hidden");
    studentNav.classList.remove("hidden");
    navItdaControlBtn?.classList.add("hidden");
    dirAddBtn?.classList.add("hidden");
    dirReferBtn?.classList.add("hidden");
    dirExportBtn?.classList.add("hidden");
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

  // RBAC ROUTE GUARD: Protect Faculty/Teacher and Student pages based on authenticated role
  if (!currentUser) {
    document.getElementById("appContainer")?.classList.add("hidden");
    document.getElementById("loginPage")?.classList.remove("hidden");
    return;
  }

  if (currentUser.role === "guest" && pageId !== "asr-directory") {
    showRbacDenied(
      "Access " + pageId.replace(/^(teacher|student)-/, "").toUpperCase(),
      "Authenticated Faculty, Student, or ITDA Admin"
    );
    return;
  }

  const teacherRestrictedPages = [
    "teacher-dashboard",
    "teacher-register",
    "teacher-students",
    "teacher-leaves",
    "teacher-analytics",
    "manage-academics",
    "teacher-parent-chat",
    "itda-referrals"
  ];

  if (currentUser.role === "student" && teacherRestrictedPages.filter(p => p !== "teacher-students").includes(pageId)) {
    showRbacDenied(
      "Access " + pageId.replace(/^(teacher|manage)-/, "").toUpperCase(),
      "Faculty / Administration"
    );
    return;
  }

  if (currentUser.role === "parent" && teacherRestrictedPages.includes(pageId)) {
    showRbacDenied(
      "Access " + pageId.replace(/^(teacher|manage)-/, "").toUpperCase(),
      "Faculty / Administration"
    );
    return;
  }

  if (pageId === "teacher-register" && !hasPermission("mark_attendance")) {
    showRbacDenied(
      "Access Daily Attendance Register",
      "Faculty / Teacher Only (ITDA Admin does not take class attendance)"
    );
    return;
  }

  if (pageId === "itda-control" && !hasPermission("manage_site_config")) {
    showRbacDenied(
      "Operate ITDA Website Control Studio & Toppers",
      "ITDA District Admin Only"
    );
    return;
  }

  const studentOnlyPages = [
    "student-dashboard",
    "student-subjects",
    "student-calendar",
    "student-leaves",
    "student-profile"
  ];

  if (currentUser.role !== "student" && studentOnlyPages.includes(pageId)) {
    showRbacDenied(
      "Access Student Personal Hub",
      "Authenticated Student (Roll-Based Account)"
    );
    return;
  }

  const parentOnlyPages = [
    "parent-dashboard",
    "parent-messages"
  ];

  if (currentUser.role !== "parent" && parentOnlyPages.includes(pageId)) {
    showRbacDenied(
      "Access Parent Portal",
      "Authenticated Parent (Roll-Based Account)"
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
      if (currentUser.role === "student") {
        pageTitle.textContent = "Classmates List";
        pageSubtitle.textContent = "Roll numbers and names only (other student details protected)";
      } else {
        pageTitle.textContent = "Students Directory";
        pageSubtitle.textContent = "Comprehensive student records, profile editing, and admissions";
      }
      renderStudentsDirectory();
      break;
    case "manage-academics":
      pageTitle.textContent = "Subjects & Student Marks";
      pageSubtitle.textContent = "Manage curriculum subjects, internal/external marks & grades";
      renderManageAcademics();
      break;
    case "itda-control":
      pageTitle.textContent = "ITDA Website Control Studio";
      pageSubtitle.textContent = "Customize colors, images, fonts, layout & highlighted toppers list";
      renderItdaControlStudio();
      break;
    case "itda-referrals":
      pageTitle.textContent = "School & College Referrals";
      pageSubtitle.textContent = "ITDA Admin referrals to any school or college; Teachers admit referred students";
      renderReferralsPage();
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
      pageTitle.textContent = "Subjects & Academic Marks";
      pageSubtitle.textContent = "Your subject-wise attendance, internal/external marks & grades";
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

    // Parent & Conversation Views
    case "parent-dashboard":
      pageTitle.textContent = "Child Performance Hub";
      pageSubtitle.textContent = "Observe your child's school attendance, subject marks & leave status";
      renderParentDashboard();
      break;
    case "parent-messages":
      pageTitle.textContent = "Send Performance to Faculty";
      pageSubtitle.textContent = "Parent ↔ Faculty conversation (monitored by ITDA Admin)";
      renderParentMessagesPage();
      break;
    case "teacher-parent-chat":
      pageTitle.textContent = "Parent ↔ Faculty Conversations";
      pageSubtitle.textContent = "Review parent performance updates, reply to parents & ITDA Admin moderation";
      renderTeacherParentChatPage();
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
// PARENT CONTACT HELPERS (DIRECT TAP CALL & WHATSAPP LOGOS)
// ========================================================
let lastParentContactAction = null;

function normalizePhoneForTel(phone) {
  const raw = String(phone || "").trim();
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7) return "";
  if (raw.startsWith("+")) return `tel:+${digits}`;
  if (digits.length === 10) return `tel:+91${digits}`;
  return `tel:${digits}`;
}

function normalizePhoneForWhatsApp(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 7) return "";
  const waDigits = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${waDigits}`;
}

function recordDirectParentCall(el, stopProp = false, event = null) {
  if (stopProp && event && typeof event.stopPropagation === "function") {
    event.stopPropagation();
  }
  if (!el) return false;
  const ds = el.dataset || {};
  const phone = ds.call || "";
  const studentName = ds.name || "";
  const telUrl = normalizePhoneForTel(phone);
  if (!telUrl) {
    if (event && typeof event.preventDefault === "function") event.preventDefault();
    toast("No valid parent contact number found to call.", "warning");
    return false;
  }
  lastParentContactAction = { type: "call", telUrl, phone: String(phone), studentName: String(studentName) };
  toast(`Calling ${studentName ? studentName + "'s parent" : "parent"} (${phone})...`, "info");
  return true;
}

function recordDirectParentWhatsApp(el, event = null) {
  if (event && typeof event.stopPropagation === "function") {
    event.stopPropagation();
  }
  if (!el) return false;
  const ds = el.dataset || {};
  const phone = ds.wa || "";
  const studentName = ds.name || "";
  const waUrl = normalizePhoneForWhatsApp(phone);
  if (!waUrl) {
    if (event && typeof event.preventDefault === "function") event.preventDefault();
    toast("No valid parent WhatsApp number found.", "warning");
    return false;
  }
  lastParentContactAction = { type: "whatsapp", waUrl, phone: String(phone), studentName: String(studentName) };
  toast(`Opening WhatsApp for ${studentName ? studentName + "'s parent" : "parent"} (${phone})...`, "success");
  return true;
}

function openParentCall(phone, studentName = "") {
  const telUrl = normalizePhoneForTel(phone);
  if (!telUrl) {
    toast("No valid parent contact number found to call.", "warning");
    return false;
  }
  lastParentContactAction = { type: "call", telUrl, phone: String(phone || ""), studentName: String(studentName || "") };
  if (typeof document !== "undefined") {
    const dialLink = document.createElement("a");
    dialLink.href = telUrl;
    if (dialLink.style) dialLink.style.display = "none";
    if (document.body && typeof document.body.appendChild === "function") {
      document.body.appendChild(dialLink);
    }
    if (typeof dialLink.click === "function") dialLink.click();
    if (typeof dialLink.remove === "function") dialLink.remove();
  }
  toast(`Calling ${studentName ? studentName + "'s parent" : "parent"} (${phone})...`, "info");
  return true;
}

function openParentWhatsApp(phone, studentName = "") {
  const waUrl = normalizePhoneForWhatsApp(phone);
  if (!waUrl) {
    toast("No valid parent WhatsApp number found.", "warning");
    return false;
  }
  lastParentContactAction = { type: "whatsapp", waUrl, phone: String(phone || ""), studentName: String(studentName || "") };
  const opened = typeof window !== "undefined" && typeof window.open === "function"
    ? window.open(waUrl, "_blank", "noopener,noreferrer")
    : null;
  if (!opened && typeof document !== "undefined") {
    const waLink = document.createElement("a");
    waLink.href = waUrl;
    waLink.target = "_blank";
    waLink.rel = "noopener noreferrer";
    if (document.body && typeof document.body.appendChild === "function") {
      document.body.appendChild(waLink);
    }
    if (typeof waLink.click === "function") waLink.click();
    if (typeof waLink.remove === "function") waLink.remove();
  }
  toast(`Opening WhatsApp for ${studentName ? studentName + "'s parent" : "parent"} (${phone})...`, "success");
  return true;
}

function renderParentContactWidget(student, contextKey = "list", compact = false) {
  const s = student || {};
  const callPhone = String(s.parentContact || "").trim();
  const waPhone = String(s.parentWhatsapp || callPhone).trim();
  if (!callPhone && !waPhone) {
    const canEdit = typeof hasPermission === "function" && hasPermission("edit_student");
    return canEdit && s.rollNumber
      ? `<span class="text-muted">—</span><button type="button" class="btn btn-sm btn-outline contact-add-btn" onclick="openEditModal('${escapeHtml(s.rollNumber)}')">+ Add Contact</button>`
      : `<span class="text-muted">—</span>`;
  }

  const displayNum = callPhone || waPhone;
  const targetWa = waPhone || callPhone;
  const telHref = normalizePhoneForTel(displayNum) || "#";
  const waHref = normalizePhoneForWhatsApp(targetWa) || "#";
  const safeName = escapeHtml(s.name || "");
  const safeCall = escapeHtml(displayNum);
  const safeWa = escapeHtml(targetWa);

  const callSvg = `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 011 1V20a1 1 0 01-1 1C10.61 21 3 13.39 3 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.46.57 3.58a1 1 0 01-.25 1.01l-2.2 2.2z"/></svg>`;
  const waSvg = `<svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.97.58 3.88 1.67 5.51L2 22l4.71-1.76a9.87 9.87 0 005.33 1.56h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2zm5.79 14.12c-.24.68-1.41 1.3-1.95 1.38-.51.08-1.15.11-1.85-.11-.43-.14-.98-.32-1.69-.63-2.97-1.28-4.91-4.27-5.06-4.47-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.38.79-.38.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.17-.31.38-.45.51-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.03 1.12 1 2.07 1.31 2.37 1.46.3.15.47.12.65-.08.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.49.22.56.34.08.12.08.7-.16 1.38z"/></svg>`;

  const logosHtml = `
    <div class="parent-contact-logos">
      <a href="${escapeHtml(telHref)}"
         class="contact-logo-btn call-logo"
         data-call="${safeCall}"
         data-name="${safeName}"
         onclick="recordDirectParentCall(this, true, event)"
         title="Tap to Call (${safeCall})"
         aria-label="Call Parent">${callSvg}</a>
      <a href="${escapeHtml(waHref)}"
         target="_blank"
         rel="noopener noreferrer"
         class="contact-logo-btn wa-logo"
         data-wa="${safeWa}"
         data-name="${safeName}"
         onclick="recordDirectParentWhatsApp(this, event)"
         title="Tap to Open WhatsApp (${safeWa})"
         aria-label="WhatsApp Parent">${waSvg}</a>
    </div>
  `;

  if (compact) return logosHtml;

  return `
    <div class="parent-contact-widget">
      <div class="parent-contact-row">
        <a href="${escapeHtml(telHref)}"
           class="parent-phone-tap-link"
           data-call="${safeCall}"
           data-name="${safeName}"
           onclick="recordDirectParentCall(this, true, event)"
           title="Tap number to Call ${safeCall}">
          ${safeCall}
        </a>
        ${logosHtml}
      </div>
      <div class="parent-tap-hint">Tap number to Call • Logos: Call / WhatsApp${targetWa !== displayNum ? ` (WA: ${safeWa})` : ''}</div>
    </div>
  `;
}

function syncParentWhatsappField(mode) {
  const prefix = mode === "edit" ? "edit" : "admission";
  const sameChk = document.getElementById(`${prefix}WhatsappSame`);
  const callEl = document.getElementById(`${prefix}ParentPhone`);
  const waEl = document.getElementById(`${prefix}ParentWhatsapp`);
  if (sameChk && sameChk.checked && callEl && waEl) {
    waEl.value = callEl.value;
  }
}

function toggleParentWhatsappSame(mode) {
  const prefix = mode === "edit" ? "edit" : "admission";
  const sameChk = document.getElementById(`${prefix}WhatsappSame`);
  const callEl = document.getElementById(`${prefix}ParentPhone`);
  const waEl = document.getElementById(`${prefix}ParentWhatsapp`);
  if (sameChk && sameChk.checked && callEl && waEl) {
    waEl.value = callEl.value;
  }
}

function handleCustomWhatsappInput(mode) {
  const prefix = mode === "edit" ? "edit" : "admission";
  const sameChk = document.getElementById(`${prefix}WhatsappSame`);
  const callEl = document.getElementById(`${prefix}ParentPhone`);
  const waEl = document.getElementById(`${prefix}ParentWhatsapp`);
  if (sameChk && callEl && waEl) {
    sameChk.checked = waEl.value.trim() === callEl.value.trim();
  }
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
          <div style="display:flex; align-items:center; gap:8px;">
            ${(student.parentContact || student.parentWhatsapp) ? renderParentContactWidget(student, "dash", true) : ''}
            <span class="shortage-badge">${stat.percentage}%</span>
          </div>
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

  renderToppersSpotlight("teacherToppersGrid");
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
  renderAttendanceDelegationBanner();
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
  // RBAC GUARD: Strictly Faculty / Teacher Only (on-campus with students)
  if (!hasPermission("mark_attendance")) {
    showRbacDenied("Mark Student Attendance", "Faculty / Teacher Only (On-campus Teacher required)");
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
  if (!hasPermission("mark_attendance")) {
    showRbacDenied("Bulk Mark Attendance", "Faculty / Teacher Only (On-campus Teacher required)");
    return;
  }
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
  if (!hasPermission("mark_attendance")) {
    showRbacDenied("Reset Attendance Date", "Faculty / Teacher Only (On-campus Teacher required)");
    return;
  }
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
  const thead = document.getElementById("directoryTableThead");
  if (!tbody) return;
  tbody.innerHTML = "";

  const isStudentViewer = currentUser && currentUser.role === "student";
  const query = document.getElementById("directorySearchInput")?.value.trim().toLowerCase() || "";
  const sectionFilter = document.getElementById("directorySectionFilter")?.value || "ALL";
  let sortBy = document.getElementById("directorySortSelect")?.value || "roll-asc";
  if (isStudentViewer && (sortBy === "percent-asc" || sortBy === "percent-desc")) {
    sortBy = "roll-asc";
  }

  if (thead) {
    thead.innerHTML = isStudentViewer
      ? `<tr>
          <th>ROLL</th>
          <th>CLASSMATE NAME</th>
          <th>CLASS &amp; SECTION</th>
          <th style="text-align:center;">ACCESS</th>
        </tr>`
      : `<tr>
          <th>ROLL</th>
          <th>STUDENT NAME</th>
          <th>CLASS &amp; SECTION</th>
          <th>CONTACT &amp; VILLAGE</th>
          <th>JOINING DATE</th>
          <th>ATTENDANCE %</th>
          <th style="text-align: center;">ACTIONS</th>
        </tr>`;
  }

  let list = [...students];

  // Filtering (in student mode, restrict search to Roll # and Name only so private fields cannot be probed)
  list = list.filter(s => {
    if (sectionFilter !== "ALL" && s.section !== sectionFilter) return false;
    if (query) {
      const matchRoll = String(s.rollNumber).toLowerCase().includes(query);
      const matchName = String(s.name).toLowerCase().includes(query);
      if (isStudentViewer) {
        return matchRoll || matchName;
      }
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

  document.getElementById("directoryCountLabel").textContent = isStudentViewer
    ? `Showing ${list.length} of ${students.length} classmates (Names Only)`
    : `Showing ${list.length} of ${students.length} students`;

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${isStudentViewer ? 4 : 7}" style="text-align:center; padding:32px; color:var(--text-muted);">No student records found.</td></tr>`;
    return;
  }

  list.forEach(s => {
    const tr = document.createElement("tr");

    if (isStudentViewer) {
      const isSelf = String(s.rollNumber) === String(currentUser.rollNumber);
      if (isSelf) tr.style.background = "var(--success-light)";
      tr.innerHTML = `
        <td><b>#${escapeHtml(s.rollNumber)}</b></td>
        <td>
          <div class="student-meta-cell">
            <div class="student-table-avatar">${isSelf && s.photo ? `<img src="${s.photo}" alt="${escapeHtml(s.name)}" class="student-avatar-img">` : escapeHtml(s.name.charAt(0))}</div>
            <div>
              <div class="student-table-name">${escapeHtml(s.name)}${isSelf ? ' <span class="badge badge-success" style="font-size:10px;">YOU</span>' : ''}</div>
              ${isSelf ? `<div class="student-table-sub">${escapeHtml(s.email || 'Your Verified Account')}</div>` : ''}
            </div>
          </div>
        </td>
        <td>
          <div>${escapeHtml(s.className || 'B.Tech CSE')}</div>
          <span class="badge badge-subtle">${escapeHtml(s.section || 'Sec-A')}</span>
        </td>
        <td style="text-align:center;">
          ${isSelf
            ? `<button class="btn btn-sm btn-outline-success" onclick="openDossierModal('${escapeHtml(s.rollNumber)}')">👁 My Dossier</button>`
            : `<span class="badge badge-subtle">🔒 Private</span>`}
        </td>
      `;
      tbody.appendChild(tr);
      return;
    }

    const stat = getStudentAttendanceStats(s.rollNumber);
    let chipClass = "safe";
    if (stat.percentage < 65) chipClass = "danger";
    else if (stat.percentage < 75) chipClass = "warning";

    tr.innerHTML = `
      <td><b>#${s.rollNumber}</b></td>
      <td>
        <div class="student-meta-cell">
          <div class="student-table-avatar">${s.photo ? `<img src="${s.photo}" alt="${escapeHtml(s.name)}" class="student-avatar-img">` : escapeHtml(s.name.charAt(0))}</div>
          <div>
            <div class="student-table-name">${escapeHtml(s.name)}${s.documentPdf ? ' <span title="PDF Document Attached">📄</span>' : ''}</div>
            <div class="student-table-sub">${escapeHtml(s.email || '—')}</div>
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
        ${(s.parentContact || s.parentWhatsapp) ? `<div style="margin-top:4px;">${renderParentContactWidget(s, "dir")}</div>` : ''}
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
  // RBAC GUARD: Strictly Faculty / Teacher Only (ITDA Admin issues Referrals instead)
  if (!hasPermission("add_student")) {
    showRbacDenied(
      "Add / Enroll New Student",
      "Faculty / Teacher Only (ITDA Admin can refer students to any school or college instead)"
    );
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
  const relEl = document.getElementById("admissionGuardianRelation");
  if (relEl) relEl.value = "Father";
  const sameEl = document.getElementById("admissionWhatsappSame");
  if (sameEl) sameEl.checked = true;
  const pPassEl = document.getElementById("admissionParentPassword");
  if (pPassEl) pPassEl.value = "parent123";
  resetStudentMediaDraft("admission");

  modal.showModal();
}

function closeAdmissionModal() {
  activeReferralAdmissionId = null;
  stopStudentCamera("admission");
  document.getElementById("newStudentModal").close();
}

function handleSaveNewStudent(event) {
  event.preventDefault();
  if (!hasPermission("add_student")) {
    showRbacDenied(
      "Add / Enroll New Student",
      "Faculty / Teacher Only (ITDA Admin can refer students to any school or college instead)"
    );
    return;
  }

  const roll = document.getElementById("admissionRoll").value.trim();
  const name = document.getElementById("admissionName").value.trim();

  // Check unique roll number
  if (students.some(s => String(s.rollNumber).toLowerCase() === roll.toLowerCase())) {
    toast(`Roll number "${roll}" already exists! Please use a unique roll number.`, "danger");
    return;
  }

  const parentContact = document.getElementById("admissionParentPhone").value.trim();
  const rawWa = document.getElementById("admissionParentWhatsapp")?.value.trim() || "";
  const waSame = document.getElementById("admissionWhatsappSame")?.checked;
  const parentWhatsapp = (waSame || !rawWa) ? parentContact : rawWa;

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
    motherName: document.getElementById("admissionMother")?.value.trim() || "",
    guardianRelation: document.getElementById("admissionGuardianRelation")?.value || "Father",
    parentContact,
    parentWhatsapp,
    parentPassword: document.getElementById("admissionParentPassword")?.value.trim() || "parent123",
    aadhaar: document.getElementById("admissionAadhaar").value.trim() || `XXXX-XXXX-${String(1000 + Number(roll))}`,
    bankAccount: document.getElementById("admissionBank").value.trim() || `SBIN00${String(45600 + Number(roll))}`,
    password: document.getElementById("admissionPassword").value.trim() || "student123",
    photo: studentMediaDraft.admission.photo || "",
    documentPdf: studentMediaDraft.admission.documentPdf ? { ...studentMediaDraft.admission.documentPdf } : null
  };

  students.push(newStudent);
  students.sort((a, b) => Number(a.rollNumber) - Number(b.rollNumber));

  if (activeReferralAdmissionId) {
    const refIdx = studentReferrals.findIndex(r => String(r.id) === String(activeReferralAdmissionId));
    if (refIdx !== -1) {
      studentReferrals[refIdx].status = "Enrolled by Teacher";
      studentReferrals[refIdx].admittedRoll = roll;
      studentReferrals[refIdx].admittedAt = formatDateDisplay(todayDateString());
    }
    activeReferralAdmissionId = null;
  }

  // Initialize attendance for today as present
  const today = todayDateString();
  if (!attendance[today]) attendance[today] = {};
  attendance[today][roll] = "present";

  saveToStorage();
  populateQuickStudentDropdown();
  if (typeof populateQuickParentDropdown === "function") populateQuickParentDropdown();
  updateReferralsBadge();
  closeAdmissionModal();

  renderStudentsDirectory();
  renderAttendanceRegister();
  renderTeacherDashboard();
  renderTeacherAnalytics();
  renderReferralsPage();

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
  const editMotherEl = document.getElementById("editMother");
  if (editMotherEl) editMotherEl.value = student.motherName || "";
  const editRelEl = document.getElementById("editGuardianRelation");
  if (editRelEl) editRelEl.value = student.guardianRelation || "Father";
  document.getElementById("editParentPhone").value = student.parentContact || "";
  const editWaEl = document.getElementById("editParentWhatsapp");
  const effectiveWa = student.parentWhatsapp || student.parentContact || "";
  if (editWaEl) editWaEl.value = effectiveWa;
  const editSameEl = document.getElementById("editWhatsappSame");
  if (editSameEl) editSameEl.checked = !student.parentWhatsapp || student.parentWhatsapp === (student.parentContact || "");
  const editPPassEl = document.getElementById("editParentPassword");
  if (editPPassEl) editPPassEl.value = student.parentPassword || "parent123";
  document.getElementById("editVillage").value = student.village || "";
  document.getElementById("editAadhaar").value = student.aadhaar || "";
  document.getElementById("editBank").value = student.bankAccount || "";
  document.getElementById("editPassword").value = student.password || "student123";
  resetStudentMediaDraft("edit", student.photo || "", student.documentPdf || null);

  document.getElementById("editStudentModalSubtitle").textContent = `Editing records for ${student.name} (#${student.rollNumber})`;
  document.getElementById("editStudentModal").showModal();
}

function closeEditModal() {
  stopStudentCamera("edit");
  document.getElementById("editStudentModal").close();
}

function handleSaveEditedStudent(event) {
  event.preventDefault();
  if (!hasPermission("edit_student")) {
    showRbacDenied("Edit Student Record", "Faculty / Administration");
    return;
  }

  const roll = document.getElementById("editOriginalRoll").value;
  const idx = students.findIndex(s => s.rollNumber === roll);
  if (idx === -1) return;

  const editParentContact = document.getElementById("editParentPhone").value.trim();
  const editRawWa = document.getElementById("editParentWhatsapp")?.value.trim() || "";
  const editWaSame = document.getElementById("editWhatsappSame")?.checked;
  const editParentWhatsapp = (editWaSame || !editRawWa) ? editParentContact : editRawWa;

  students[idx].name = document.getElementById("editName").value.trim();
  students[idx].className = document.getElementById("editClass").value.trim();
  students[idx].section = document.getElementById("editSection").value;
  students[idx].joiningDate = document.getElementById("editJoiningDate").value.trim();
  students[idx].email = document.getElementById("editEmail").value.trim();
  students[idx].phone = document.getElementById("editPhone").value.trim();
  students[idx].bloodGroup = document.getElementById("editBlood").value.trim();
  students[idx].fatherName = document.getElementById("editFather").value.trim();
  if (document.getElementById("editMother")) {
    students[idx].motherName = document.getElementById("editMother").value.trim();
  }
  if (document.getElementById("editGuardianRelation")) {
    students[idx].guardianRelation = document.getElementById("editGuardianRelation").value || "Father";
  }
  students[idx].parentContact = editParentContact;
  students[idx].parentWhatsapp = editParentWhatsapp;
  if (document.getElementById("editParentPassword")) {
    students[idx].parentPassword = document.getElementById("editParentPassword").value.trim() || "parent123";
  }
  students[idx].village = document.getElementById("editVillage").value.trim();
  students[idx].aadhaar = document.getElementById("editAadhaar").value.trim();
  students[idx].bankAccount = document.getElementById("editBank").value.trim();
  students[idx].password = document.getElementById("editPassword").value.trim();
  students[idx].photo = studentMediaDraft.edit.photo || "";
  students[idx].documentPdf = studentMediaDraft.edit.documentPdf ? { ...studentMediaDraft.edit.documentPdf } : null;

  saveToStorage();
  if (typeof populateQuickParentDropdown === "function") populateQuickParentDropdown();
  closeEditModal();

  renderStudentsDirectory();
  renderAttendanceRegister();
  renderTeacherDashboard();
  renderTeacherAnalytics();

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
  // RBAC ROLL-BASED GUARD: Students may only open their own roll dossier
  if (currentUser && currentUser.role === "student" && String(rollNumber) !== String(currentUser.rollNumber)) {
    showRbacDenied(
      `View Private Student Dossier (Roll #${rollNumber})`,
      `Faculty / Admin or Student Roll #${currentUser.rollNumber}`
    );
    return;
  }
  if (!currentUser || (!hasPermission("view_all_dossiers") && currentUser.role !== "student")) {
    showRbacDenied("View Student Dossier", "Authenticated Faculty, Admin, or Own Student Roll");
    return;
  }

  const student = students.find(s => String(s.rollNumber) === String(rollNumber));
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
          <div class="profile-field-item"><label>Father / Guardian (${escapeHtml(student.guardianRelation || 'Father')})</label><span>${escapeHtml(student.fatherName || '—')}</span></div>
          ${student.motherName ? `<div class="profile-field-item"><label>Mother's Name</label><span>${escapeHtml(student.motherName)}</span></div>` : ''}
          <div class="profile-field-item"><label>Parent Contact</label><div>${renderParentContactWidget(student, "dossier")}</div></div>
          <div class="profile-field-item"><label>Hometown / Village</label><span>${student.village || '—'}</span></div>
          ${hasPermission("edit_student") ? `<div class="profile-field-item"><label>Portal Password</label><span>${student.password || 'student123'}</span></div>` : ''}
        </div>
      </div>

      <div>
        <div class="modal-section-title">Student Photo &amp; Attendance</div>
        <div style="text-align:center; padding:16px; background:var(--bg-subtle); border-radius:12px; margin-bottom:14px;">
          ${student.photo ? `<div class="student-avatar-big" style="margin: 0 auto 10px;"><img src="${student.photo}" alt="${escapeHtml(student.name)}" class="student-avatar-img"></div>` : ''}
          <strong style="font-size:36px; color: ${stat.percentage >= 75 ? 'var(--success)' : 'var(--danger)'};">${stat.percentage}%</strong>
          <p style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">Cumulative Attendance Rate</p>
          ${student.documentPdf ? `
            <div style="margin-top:10px; padding-top:10px; border-top:1px dashed var(--border-light);">
              <button type="button" class="btn btn-sm btn-outline" onclick="openStudentPdf('${escapeHtml(student.rollNumber)}')">
                📄 View PDF (${escapeHtml(student.documentPdf.name || 'Document.pdf')})
              </button>
            </div>
          ` : ''}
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
        <div class="student-table-name">${escapeHtml(l.studentName)}</div>
        <div class="student-table-sub">Roll #${escapeHtml(l.rollNumber)}${l.recipient ? ` • To: ${escapeHtml(l.recipient)}` : ''}</div>
      </td>
      <td><span class="badge badge-subtle">${escapeHtml(l.leaveType)}</span></td>
      <td>
        <div>${formatDateDisplay(l.fromDate)} to ${formatDateDisplay(l.toDate)}</div>
      </td>
      <td>
        ${l.subject ? `<div style="font-weight:700; font-size:12px; margin-bottom:2px;">${escapeHtml(l.subject)}</div>` : ''}
        <div style="max-width: 280px; font-size:12px; line-height:1.4;">${escapeHtml(l.reason)}</div>
      </td>
      <td>${statusBadge}</td>
      <td style="text-align: center;">
        <div style="display:flex; gap:6px; justify-content:center; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-outline" onclick="openLeaveLetterModal('${escapeHtml(l.id)}')" title="Read Full Student Leave Letter">📄 Read Letter</button>
          ${l.status === 'Pending' ? `
            <button type="button" class="btn btn-sm btn-outline-success" onclick="decideLeave('${escapeHtml(l.id)}', 'Approved')">Approve</button>
            <button type="button" class="btn btn-sm btn-outline-danger" onclick="decideLeave('${escapeHtml(l.id)}', 'Rejected')">Reject</button>
          ` : ''}
        </div>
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

function decideLeave(leaveId, decision, remark = "") {
  // RBAC GUARD: Only Faculty and Admin can approve or reject leaves
  if (!hasPermission("approve_leave")) {
    showRbacDenied("Approve / Reject Student Leaves", "Faculty / Administration");
    return;
  }
  const target = leaves.find(l => l.id === leaveId);
  if (!target) return;
  target.status = decision;
  target.decidedBy = currentUser?.displayName || "Faculty / ITDA Admin";
  target.decidedOn = formatDateDisplay(todayDateString());
  if (remark) target.remark = remark;
  saveToStorage();
  updatePendingLeavesBadge();
  renderTeacherLeaves();
  toast(`Leave request ${leaveId} was ${decision.toLowerCase()}!`, "info");
}

function formatLeaveLetterForModal(l) {
  if (l.letterText) return l.letterText;
  const student = students.find(s => String(s.rollNumber) === String(l.rollNumber));
  const classInfo = student ? `${student.className || "B.Tech CS"} (${student.section || "Section A"})` : "Academic Batch";
  return `Date: ${formatDateDisplay(l.appliedOn || todayDateString())}\n` +
    `To: ${l.recipient || "Class Faculty / APO (Education) / ITDA Admin"}, ITDA Paderu\n` +
    `From: ${l.studentName} (Roll #${l.rollNumber} • ${classInfo})\n` +
    `Category: ${l.leaveType}\n` +
    `Subject: ${l.subject || `Leave Request (${l.leaveType})`}\n\n` +
    `Respected Sir/Madam,\n` +
    `${l.reason}\n\n` +
    `Leave Period: ${formatDateDisplay(l.fromDate)} to ${formatDateDisplay(l.toDate)}\n` +
    `Thanking you,\n` +
    `${l.studentName} (Roll #${l.rollNumber})`;
}

function openLeaveLetterModal(leaveId) {
  if (!currentUser || currentUser.role === "guest") {
    showRbacDenied("Read Student Leave Letter", "Faculty, ITDA Admin, or Leave Owner");
    return;
  }
  const target = leaves.find(l => String(l.id) === String(leaveId));
  if (!target) return;

  if ((currentUser.role === "student" || currentUser.role === "parent") && String(target.rollNumber) !== String(currentUser.rollNumber)) {
    showRbacDenied(`Read Leave Letter (${target.id})`, `Faculty / ITDA Admin or Roll #${currentUser.rollNumber}`);
    return;
  }

  const modal = document.getElementById("leaveLetterModal");
  const titleEl = document.getElementById("leaveLetterModalTitle");
  const subEl = document.getElementById("leaveLetterModalSubtitle");
  const metaBadge = document.getElementById("leaveLetterMetaBadge");
  const statusBadge = document.getElementById("leaveLetterStatusBadge");
  const bodyEl = document.getElementById("leaveLetterModalBody");
  const reviewSec = document.getElementById("leaveLetterReviewSection");
  const decisionWrap = document.getElementById("leaveLetterDecisionActions");
  const remarkInput = document.getElementById("leaveDecisionRemarkInput");
  const approveBtn = document.getElementById("leaveLetterApproveBtn");
  const rejectBtn = document.getElementById("leaveLetterRejectBtn");

  if (titleEl) titleEl.textContent = `Leave Letter — ${target.studentName} (Roll #${target.rollNumber})`;
  if (subEl) subEl.textContent = target.subject || `${target.leaveType} • ${formatDateDisplay(target.fromDate)} to ${formatDateDisplay(target.toDate)}`;
  if (metaBadge) metaBadge.textContent = `${target.id} • Applied: ${formatDateDisplay(target.appliedOn)}`;

  if (statusBadge) {
    if (target.status === "Approved") {
      statusBadge.className = "badge badge-success";
      statusBadge.textContent = "✓ Approved";
    } else if (target.status === "Rejected") {
      statusBadge.className = "badge badge-danger";
      statusBadge.textContent = "✕ Rejected";
    } else {
      statusBadge.className = "badge badge-warning";
      statusBadge.textContent = "Pending Review";
    }
  }

  let letterDisplay = formatLeaveLetterForModal(target);
  if (target.status !== "Pending") {
    letterDisplay += `\n\n--- Review Decision ---\nStatus: ${target.status}`;
    if (target.decidedBy) letterDisplay += ` by ${target.decidedBy}`;
    if (target.decidedOn) letterDisplay += ` on ${target.decidedOn}`;
    if (target.remark) letterDisplay += `\nRemark: ${target.remark}`;
  }
  if (bodyEl) bodyEl.textContent = letterDisplay;

  const canDecide = hasPermission("approve_leave") && target.status === "Pending";
  if (remarkInput) remarkInput.value = "";
  reviewSec?.classList.toggle("hidden", !canDecide);
  decisionWrap?.classList.toggle("hidden", !canDecide);

  if (canDecide && approveBtn && rejectBtn) {
    approveBtn.onclick = () => {
      const rmk = remarkInput?.value.trim() || "";
      decideLeave(target.id, "Approved", rmk);
      closeLeaveLetterModal();
    };
    rejectBtn.onclick = () => {
      const rmk = remarkInput?.value.trim() || "";
      decideLeave(target.id, "Rejected", rmk);
      closeLeaveLetterModal();
    };
  }

  modal?.showModal();
}

function closeLeaveLetterModal() {
  document.getElementById("leaveLetterModal")?.close();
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
        ${renderParentContactWidget(student, "shortage")}
        <div class="student-table-sub">Guardian (${escapeHtml(student.guardianRelation || 'Father')}): ${escapeHtml(student.fatherName || '—')}${student.motherName ? ' • ' + escapeHtml(student.motherName) : ''}</div>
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
  if (!hasPermission("export_reports")) {
    showRbacDenied("Export Defaulters CSV Report", "Faculty / Administration");
    return;
  }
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
  if (!hasPermission("export_reports")) {
    showRbacDenied("Export Full Students Attendance CSV", "Faculty / Administration");
    return;
  }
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
  const heroAvatar = document.getElementById("studentHeroAvatar");
  if (heroAvatar) {
    if (s.photo) {
      heroAvatar.innerHTML = `<img src="${s.photo}" alt="${escapeHtml(s.name)}" class="student-avatar-img">`;
    } else {
      heroAvatar.textContent = s.name.charAt(0);
    }
  }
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

  // Highlighted Toppers Spotlight & Classmates Roster (Names Only)
  renderToppersSpotlight("studentToppersGrid");
  populateStudentClassmatesTable();
}

function renderStudentSubjects() {
  if (!currentUser || currentUser.role !== "student") return;
  const roll = currentUser.rollNumber;
  const stat = getStudentAttendanceStats(roll);

  const container = document.getElementById("studentSubjectsGrid");
  const summaryBar = document.getElementById("studentMarksSummaryBar");
  if (!container) return;
  container.innerHTML = "";

  const activeSubjects = subjects.length > 0 ? subjects : [];
  let totalObtained = 0;
  let totalMax = 0;

  activeSubjects.forEach((sub, idx) => {
    const variance = sub.variance ?? ((idx % 2 === 0 ? 3 : -2));
    const subPct = Math.min(100, Math.max(45, stat.percentage + variance));
    const classesHeld = Math.max(14, stat.totalDays + (idx % 3 === 0 ? -2 : 2));
    const classesAttended = Math.round((subPct / 100) * classesHeld);
    const isSafe = subPct >= 75;

    const studentMark = (marks[roll] && marks[roll][sub.code]) || { internal: 22, external: 54 };
    const maxMarks = Number(sub.maxMarks) || 100;
    const obtained = Math.min(maxMarks, (Number(studentMark.internal) || 0) + (Number(studentMark.external) || 0));
    const markPct = Math.round((obtained / maxMarks) * 100);
    const grade = computeGradeFromPercent(markPct);
    totalObtained += obtained;
    totalMax += maxMarks;

    const card = document.createElement("div");
    card.className = "subject-card";
    card.innerHTML = `
      <div class="subject-header">
        <div>
          <h4>${escapeHtml(sub.title)}</h4>
          <span>${escapeHtml(sub.code)} • Faculty: ${escapeHtml(sub.faculty)}</span>
        </div>
        <span class="percent-chip ${isSafe ? 'safe' : 'danger'}">${subPct}% Att.</span>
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

      <div style="margin-top: 12px; padding-top: 10px; border-top: 1px dashed var(--border-light); display:flex; justify-content:space-between; align-items:center; font-size:12px;">
        <span>Marks: <b>${obtained} / ${maxMarks}</b> <span class="text-muted">(Int: ${studentMark.internal} + Ext: ${studentMark.external})</span></span>
        <span class="badge ${markPct >= 40 ? 'badge-success' : 'badge-danger'}">Grade: ${grade}</span>
      </div>
    `;
    container.appendChild(card);
  });

  if (summaryBar && totalMax > 0) {
    const overallPct = Math.round((totalObtained / totalMax) * 100);
    summaryBar.textContent = `Marks: ${totalObtained}/${totalMax} (${overallPct}% • Grade ${computeGradeFromPercent(overallPct)})`;
  }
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
        <span class="badge badge-subtle">${escapeHtml(l.leaveType)}</span>
        ${badge}
      </div>
      ${l.subject ? `<p style="font-size:13px; font-weight:800; color:var(--text-main); margin-bottom:2px;">${escapeHtml(l.subject)}</p>` : ''}
      ${l.recipient ? `<p style="font-size:11px; color:var(--primary); font-weight:600; margin-bottom:4px;">To: ${escapeHtml(l.recipient)}</p>` : ''}
      <p style="font-size:12.5px; font-weight:700; margin-bottom:4px;">${formatDateDisplay(l.fromDate)} → ${formatDateDisplay(l.toDate)}</p>
      <p style="font-size:12px; color:var(--text-muted); margin-bottom:8px;">${escapeHtml(l.reason)}</p>
      ${l.remark ? `<p style="font-size:11.5px; color:var(--primary); margin-bottom:8px;"><b>Review Remark:</b> ${escapeHtml(l.remark)}</p>` : ''}
      <button type="button" class="btn btn-sm btn-outline" onclick="openLeaveLetterModal('${escapeHtml(l.id)}')">📄 Read My Leave Letter</button>
    `;
    container.appendChild(card);
  });
}

function buildLeaveLetterText() {
  const recipient = document.getElementById("leaveRecipientSelect")?.value || "Class Faculty / APO (Education)";
  const subject = document.getElementById("leaveSubjectInput")?.value.trim() || "Request for Leave Approval";
  const type = document.getElementById("leaveTypeSelect")?.value || "Medical / Health";
  const fromDate = document.getElementById("leaveFromDate")?.value || todayDateString();
  const toDate = document.getElementById("leaveToDate")?.value || fromDate;
  const reason = document.getElementById("leaveReasonInput")?.value.trim() || "Kindly grant me leave for the above dates.";

  return `Date: ${formatDateDisplay(todayDateString())}\n` +
    `To: ${recipient}, ITDA Paderu\n` +
    `From: ${currentUser?.displayName || "Student"} (Roll #${currentUser?.rollNumber || "—"})\n` +
    `Category: ${type}\n` +
    `Subject: ${subject}\n\n` +
    `Respected Sir/Madam,\n` +
    `${reason}\n\n` +
    `Leave Period: ${formatDateDisplay(fromDate)} to ${formatDateDisplay(toDate)}\n` +
    `Thanking you,\n${currentUser?.displayName || "Student"} (Roll #${currentUser?.rollNumber || "—"})`;
}

function previewLeaveLetter() {
  if (!currentUser || currentUser.role !== "student") return;
  const box = document.getElementById("leaveLetterPreviewBox");
  if (!box) return;
  box.textContent = buildLeaveLetterText();
  box.classList.remove("hidden");
}

function handleApplyLeave(event) {
  event.preventDefault();
  if (!currentUser || currentUser.role !== "student") return;

  const recipient = document.getElementById("leaveRecipientSelect")?.value || "Class Faculty / APO (Education)";
  const subject = document.getElementById("leaveSubjectInput")?.value.trim() || "Leave Request Letter";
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
    recipient,
    subject,
    leaveType: type,
    fromDate: fromDate,
    toDate: toDate,
    reason: reason,
    letterText: buildLeaveLetterText(),
    status: "Pending",
    appliedOn: todayDateString()
  };

  leaves.unshift(newLeave);
  saveToStorage();
  updatePendingLeavesBadge();
  document.getElementById("applyLeaveForm").reset();
  document.getElementById("leaveLetterPreviewBox")?.classList.add("hidden");
  renderStudentLeaves();
  toast("Leave letter pushed to Faculty / ITDA Admin queue!", "success");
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
        <div class="profile-field-item"><label>Father / Guardian (${escapeHtml(s.guardianRelation || 'Father')})</label><span>${escapeHtml(s.fatherName || '—')}</span></div>
        ${s.motherName ? `<div class="profile-field-item"><label>Mother's Name</label><span>${escapeHtml(s.motherName)}</span></div>` : ''}
        <div class="profile-field-item"><label>Parent Contact</label><div>${renderParentContactWidget(s, "profile")}</div></div>
        <div class="profile-field-item"><label>Hometown / Village</label><span>${s.village}</span></div>
      </div>
    </div>

    <div style="background:var(--bg-subtle); padding:20px; border-radius:12px; border:1px solid var(--border-light); text-align:center;">
      <div class="student-avatar-big" style="margin: 0 auto 12px; background:var(--primary); color:white;">${s.photo ? `<img src="${s.photo}" alt="${escapeHtml(s.name)}" class="student-avatar-img">` : escapeHtml(s.name.charAt(0))}</div>
      <h3 style="font-size:16px;">${escapeHtml(s.name)}</h3>
      <p style="font-size:12px; color:var(--text-muted); margin-bottom:16px;">Verified Student Badge</p>
      ${s.documentPdf ? `
        <div style="margin-bottom:14px;">
          <button type="button" class="btn btn-sm btn-outline" onclick="openStudentPdf('${escapeHtml(s.rollNumber)}')">
            📄 View Attached PDF
          </button>
        </div>
      ` : ''}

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
  const btnUpdates = document.getElementById("btnViewUpdates");
  const officersGrid = document.getElementById("asrOfficersDirectoryGrid");
  const sachiGrid = document.getElementById("asrSachivalayamDirectoryGrid");
  const updatesGrid = document.getElementById("asrUpdatesDirectoryGrid");
  const levelTabsWrap = document.getElementById("dirLevelTabsWrap");

  btnOfficers?.classList.remove("active");
  btnSachi?.classList.remove("active");
  btnUpdates?.classList.remove("active");
  officersGrid?.classList.add("hidden");
  sachiGrid?.classList.add("hidden");
  updatesGrid?.classList.add("hidden");

  if (viewMode === "officers") {
    btnOfficers?.classList.add("active");
    officersGrid?.classList.remove("hidden");
    if (levelTabsWrap) levelTabsWrap.style.display = "flex";
  } else if (viewMode === "sachivalayam") {
    btnSachi?.classList.add("active");
    sachiGrid?.classList.remove("hidden");
    if (levelTabsWrap) levelTabsWrap.style.display = "none";
  } else {
    btnUpdates?.classList.add("active");
    updatesGrid?.classList.remove("hidden");
    if (levelTabsWrap) levelTabsWrap.style.display = "none";
  }
  renderAsrDirectory();
}

function renderAsrDirectory() {
  const officersContainer = document.getElementById("asrOfficersDirectoryGrid");
  const sachiContainer = document.getElementById("asrSachivalayamDirectoryGrid");
  const updatesContainer = document.getElementById("asrUpdatesDirectoryGrid");
  const isAdmin = hasPermission("manage_officers");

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

  const totalUpdatesBadge = document.getElementById("dirTotalUpdatesCount");
  if (totalUpdatesBadge) totalUpdatesBadge.textContent = dirUpdates.length;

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

  const filteredUpdates = dirUpdates.filter(u => {
    if (mandalFilter !== "ALL" && u.mandal && u.mandal !== "All 11 Agency Mandals" && u.mandal !== mandalFilter) {
      return false;
    }
    if (query) {
      const hay = `${u.title || ""} ${u.description || ""} ${u.mandal || ""} ${u.format || ""}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
  const visibleUpdatesBadge = document.getElementById("dirVisibleUpdatesCount");
  if (visibleUpdatesBadge) visibleUpdatesBadge.textContent = filteredUpdates.length;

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
        const safeId = escapeHtml(officer.id);

        card.innerHTML = `
          <div class="officer-card-head">
            <div style="display:flex; gap:10px; align-items:flex-start;">
              ${officer.photo ? `<img src="${officer.photo}" alt="${escapeHtml(officer.name)}" class="officer-avatar-sm">` : ''}
              <div class="officer-name-box">
                <h3>${escapeHtml(officer.name)}</h3>
                <span class="officer-desig">${escapeHtml(officer.designation)}</span>
                <span class="officer-dept">${escapeHtml(officer.department)}</span>
              </div>
            </div>
            <span class="officer-level-badge ${badgeClass}">${escapeHtml(officer.level)}</span>
          </div>

          <div class="officer-detail-row">
            <div class="detail-line">
              <strong>Mandal:</strong>
              <span style="font-weight:700; color:var(--text-main);">${escapeHtml(officer.mandal || "District HQ")}</span>
            </div>
            <div class="detail-line">
              <strong>Jurisdiction:</strong>
              <span>${escapeHtml(officer.jurisdiction)}</span>
            </div>
            <div class="detail-line">
              <strong>Office:</strong>
              <span>${escapeHtml(officer.officeLocation)}</span>
            </div>
          </div>

          <div class="officer-contact-bar">
            <a href="tel:${(officer.mobile || officer.phone || '').replace(/[^0-9+]/g, '')}" class="btn-contact btn-call" title="Call Official Contact">
              <span>📞 ${escapeHtml(officer.mobile || officer.phone)}</span>
            </a>
            <a href="mailto:${escapeHtml(officer.email || '')}" class="btn-contact btn-email" title="Send Official Email">
              <span>✉️ ${escapeHtml(officer.email || 'N/A')}</span>
            </a>
          </div>

          <div class="officer-work-box">
            <strong>Mandate & Key Responsibilities in 2026:</strong>
            <p>${escapeHtml(officer.workIn2026)}</p>
          </div>
          ${isAdmin ? `
            <div class="officer-admin-actions">
              <button type="button" class="btn btn-sm btn-outline" onclick="openOfficerModal('${safeId}')">✏️ Edit Officer</button>
              <button type="button" class="btn btn-sm btn-ghost-danger" onclick="deleteOfficer('${safeId}')">🗑 Remove</button>
            </div>
          ` : ''}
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
        const safeCode = escapeHtml(s.code);

        // Render mapped villages tags
        const villageTagsHtml = (s.mappedVillages || []).map(v => {
          const isHQ = v.toLowerCase() === (s.headquarter || "").toLowerCase();
          const isMatch = query && v.toLowerCase().includes(query);
          return `<span class="village-tag ${isHQ ? 'village-tag-hq' : ''} ${isMatch ? 'highlight' : ''}" title="${isHQ ? 'Headquarter Village' : 'Mapped Tribal Habitation'}">🏡 ${escapeHtml(v)}${isHQ ? ' (HQ)' : ''}${isAdmin ? `<button type="button" class="village-tag-remove" onclick="removeVillageFromSachivalayam('${safeCode}', '${escapeHtml(v)}')" title="Remove Village">×</button>` : ''}</span>`;
        }).join('');

        card.innerHTML = `
          <div class="sachi-card-head">
            <div class="sachi-title-box">
              <h3>🏛️ ${escapeHtml(s.name)}</h3>
              <div class="sachi-meta-row">
                <span class="sachi-code-badge">${safeCode}</span>
                <span class="sachi-mandal-badge">📍 ${escapeHtml(s.mandal)} Mandal</span>
                <span class="sachi-hq-badge">HQ: ${escapeHtml(s.headquarter)}</span>
                <span class="sachi-pop-badge">👥 Pop: ${escapeHtml(s.population)} (${escapeHtml(s.households)} Families)</span>
              </div>
            </div>
          </div>

          <!-- Mapped Villages & Tribal Habitations -->
          <div class="mapped-villages-box">
            <div class="mapped-villages-title">
              <span>🗺️ Mapped Villages &amp; Tribal Habitations (${(s.mappedVillages || []).length} Villages):</span>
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
                  <span class="sachi-officer-name">${escapeHtml(s.wed?.name || "Vacant")}</span>
                  <span class="sachi-officer-desc">${escapeHtml(s.wed?.role || "")}</span>
                </div>
                <a href="tel:${(s.wed?.phone || '').replace(/[^0-9+]/g, '')}" class="sachi-officer-call" title="Call Welfare & Education Assistant">
                  <span>📞 ${escapeHtml(s.wed?.phone || 'N/A')}</span>
                </a>
              </div>

              <!-- Panchayat Secretary -->
              <div class="sachi-officer-pill">
                <div class="sachi-officer-info">
                  <span class="sachi-officer-role" style="color:#2563eb;">🏛️ Panchayat Secretary</span>
                  <span class="sachi-officer-name">${escapeHtml(s.ps?.name || "Vacant")}</span>
                  <span class="sachi-officer-desc">${escapeHtml(s.ps?.role || "")}</span>
                </div>
                <a href="tel:${(s.ps?.phone || '').replace(/[^0-9+]/g, '')}" class="sachi-officer-call" title="Call Panchayat Secretary">
                  <span>📞 ${escapeHtml(s.ps?.phone || 'N/A')}</span>
                </a>
              </div>

              <!-- Village Revenue Officer -->
              <div class="sachi-officer-pill">
                <div class="sachi-officer-info">
                  <span class="sachi-officer-role" style="color:#b45309;">📜 Village Revenue Officer (VRO)</span>
                  <span class="sachi-officer-name">${escapeHtml(s.vro?.name || "Vacant")}</span>
                  <span class="sachi-officer-desc">${escapeHtml(s.vro?.role || "")}</span>
                </div>
                <a href="tel:${(s.vro?.phone || '').replace(/[^0-9+]/g, '')}" class="sachi-officer-call" title="Call VRO">
                  <span>📞 ${escapeHtml(s.vro?.phone || 'N/A')}</span>
                </a>
              </div>

              <!-- Health Clinic ANM -->
              <div class="sachi-officer-pill">
                <div class="sachi-officer-info">
                  <span class="sachi-officer-role" style="color:#dc2626;">💉 Village Clinic ANM & Health Worker</span>
                  <span class="sachi-officer-name">${escapeHtml(s.anm?.name || "Vacant")}</span>
                  <span class="sachi-officer-desc">${escapeHtml(s.anm?.role || "")}</span>
                </div>
                <a href="tel:${(s.anm?.phone || '').replace(/[^0-9+]/g, '')}" class="sachi-officer-call" title="Call ANM">
                  <span>📞 ${escapeHtml(s.anm?.phone || 'N/A')}</span>
                </a>
              </div>

              <!-- Mahila Police -->
              <div class="sachi-officer-pill">
                <div class="sachi-officer-info">
                  <span class="sachi-officer-role" style="color:#7c3aed;">🛡️ Mahila Police / Women Protection</span>
                  <span class="sachi-officer-name">${escapeHtml(s.mahilaPolice?.name || "Vacant")}</span>
                  <span class="sachi-officer-desc">${escapeHtml(s.mahilaPolice?.role || "")}</span>
                </div>
                <a href="tel:${(s.mahilaPolice?.phone || '').replace(/[^0-9+]/g, '')}" class="sachi-officer-call" title="Call Mahila Police">
                  <span>📞 ${escapeHtml(s.mahilaPolice?.phone || 'N/A')}</span>
                </a>
              </div>
            </div>
          </div>

          ${isAdmin ? `
            <div class="sachi-admin-actions">
              <button type="button" class="btn btn-sm btn-outline-success" onclick="quickAddVillageToSachivalayam('${safeCode}')">+ Add Village</button>
              <button type="button" class="btn btn-sm btn-outline" onclick="openSachivalayamModal('${safeCode}')">✏️ Edit Cluster &amp; Villages</button>
              <button type="button" class="btn btn-sm btn-ghost-danger" onclick="deleteSachivalayam('${safeCode}')">🗑 Delete</button>
            </div>
          ` : ''}
        `;

        sachiContainer.appendChild(card);
      });
    }
  }

  // 5. RENDER OFFICIAL UPDATES & MEDIA FEED (VIDEO, IMAGE, LINK, NOTICE)
  if (updatesContainer) {
    renderDirectoryUpdatesGrid(updatesContainer, filteredUpdates, isAdmin);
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
  currentUser = {
    role: "guest",
    username: "guest",
    displayName: "Public Citizen / Guest",
    designation: "ASR District Administration (2026)"
  };
  saveToStorage();
  document.getElementById("loginPage")?.classList.add("hidden");
  document.getElementById("appContainer")?.classList.remove("hidden");
  setupUserShell();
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
// UNIFIED PORTAL MODE SWITCHING (AUTHENTICATION-GATED RBAC)
// ========================================================
function switchPortalMode(role) {
  // If already authenticated in the requested role, keep active session
  if (currentUser && currentUser.role === role) {
    setupUserShell();
    if (role === "teacher" || role === "admin") {
      navigateTo("teacher-dashboard");
      toast(`Already authenticated as ${currentUser.displayName} (${role === "admin" ? "ITDA Admin" : "Faculty"}).`, "info");
    } else if (role === "student") {
      navigateTo("student-dashboard");
      toast(`Already authenticated as Student Roll #${currentUser.rollNumber}.`, "info");
    }
    return;
  }

  // Require credential authentication before switching to a different role
  openRoleAuthModal(role);
}

function switchToSpecificStudent(rollNumber) {
  if (!rollNumber) return;
  if (currentUser && currentUser.role === "student" && String(currentUser.rollNumber) === String(rollNumber)) {
    return;
  }
  openRoleAuthModal("student", rollNumber);
}

function openRoleAuthModal(targetRole, prefillRoll = null) {
  const modal = document.getElementById("roleAuthModal");
  if (!modal) return;

  pendingRoleAuthTarget = targetRole;

  const titleEl = document.getElementById("roleAuthTitle");
  const subtitleEl = document.getElementById("roleAuthSubtitle");
  const targetBadge = document.getElementById("roleAuthTargetBadge");
  const currentNote = document.getElementById("roleAuthCurrentNote");
  const staffFields = document.getElementById("roleAuthStaffFields");
  const studentFields = document.getElementById("roleAuthStudentFields");
  const userLabel = document.getElementById("roleAuthUserLabel");
  const userInput = document.getElementById("roleAuthUser");
  const passInput = document.getElementById("roleAuthPass");
  const rollSelect = document.getElementById("roleAuthRollSelect");
  const rollInput = document.getElementById("roleAuthRollInput");
  const studPassInput = document.getElementById("roleAuthStudentPass");
  const demoCode = document.getElementById("roleAuthDemoCode");
  const errorEl = document.getElementById("roleAuthError");
  const submitBtn = document.getElementById("roleAuthSubmitBtn");

  if (errorEl) errorEl.textContent = "";

  const currentRoleLabel = currentUser
    ? (currentUser.role === "student"
        ? `Student Roll #${currentUser.rollNumber}`
        : (RBAC_ROLES[currentUser.role]?.name || currentUser.role))
    : "Not Signed In";
  if (currentNote) currentNote.textContent = `Current: ${currentRoleLabel}`;

  if (targetRole === "teacher") {
    if (titleEl) titleEl.textContent = "Faculty Authentication";
    if (subtitleEl) subtitleEl.textContent = "Sign in to switch to Faculty / Teacher access";
    if (targetBadge) {
      targetBadge.textContent = "👨‍🏫 Target Role: Faculty";
      targetBadge.className = "badge badge-success";
    }
    staffFields?.classList.remove("hidden");
    studentFields?.classList.add("hidden");
    if (userLabel) userLabel.textContent = "Faculty Username";
    if (userInput) userInput.value = "";
    if (passInput) passInput.value = "";
    if (demoCode) demoCode.textContent = "teacher / teach123";
    if (submitBtn) submitBtn.textContent = "Authenticate & Switch to Faculty";
  } else if (targetRole === "admin") {
    if (titleEl) titleEl.textContent = "ITDA Admin Authentication";
    if (subtitleEl) subtitleEl.textContent = "Sign in to switch to ITDA District Administration";
    if (targetBadge) {
      targetBadge.textContent = "🏛️ Target Role: ITDA Admin";
      targetBadge.className = "badge badge-purple";
    }
    staffFields?.classList.remove("hidden");
    studentFields?.classList.add("hidden");
    if (userLabel) userLabel.textContent = "ITDA Admin Username";
    if (userInput) userInput.value = "";
    if (passInput) passInput.value = "";
    if (demoCode) demoCode.textContent = "admin / admin123";
    if (submitBtn) submitBtn.textContent = "Authenticate & Switch to ITDA Admin";
  } else {
    if (titleEl) titleEl.textContent = "Student Roll-Based Authentication";
    if (subtitleEl) subtitleEl.textContent = "Verify Roll # and password for student portal access";
    if (targetBadge) {
      targetBadge.textContent = "🎓 Target Role: Student (Roll #)";
      targetBadge.className = "badge badge-warning";
    }
    staffFields?.classList.add("hidden");
    studentFields?.classList.remove("hidden");

    const targetRoll = prefillRoll || (currentUser?.role === "student" ? currentUser.rollNumber : (students[0]?.rollNumber || "1"));
    if (rollSelect) {
      rollSelect.innerHTML = "";
      students.forEach(s => {
        const opt = document.createElement("option");
        opt.value = s.rollNumber;
        opt.textContent = `Roll #${s.rollNumber} - ${s.name}`;
        if (String(s.rollNumber) === String(targetRoll)) opt.selected = true;
        rollSelect.appendChild(opt);
      });
    }
    if (rollInput) rollInput.value = String(targetRoll);
    if (studPassInput) studPassInput.value = "";
    if (demoCode) demoCode.textContent = "Any Roll # (1–46) / student123";
    if (submitBtn) submitBtn.textContent = "Authenticate Student Roll";
  }

  modal.showModal();
}

function syncRoleAuthRollInput(val) {
  const rollInput = document.getElementById("roleAuthRollInput");
  if (rollInput && val) rollInput.value = val;
}

function closeRoleAuthModal() {
  const modal = document.getElementById("roleAuthModal");
  if (modal) modal.close();
  pendingRoleAuthTarget = null;
  // Restore topbar student select if user canceled a roll switch
  const topbarStudentSelect = document.getElementById("topbarStudentSelect");
  if (topbarStudentSelect && currentUser?.role === "student") {
    topbarStudentSelect.value = currentUser.rollNumber;
  }
}

function handleRoleAuthSubmit(event) {
  event.preventDefault();
  const errorEl = document.getElementById("roleAuthError");
  if (errorEl) errorEl.textContent = "";

  const targetRole = pendingRoleAuthTarget;
  if (!targetRole) return;

  if (targetRole === "teacher" || targetRole === "admin") {
    const username = document.getElementById("roleAuthUser")?.value.trim() || "";
    const password = document.getElementById("roleAuthPass")?.value || "";
    const expectedUsername = targetRole === "admin" ? "admin" : "teacher";

    const match = FACULTY_CREDS.find(
      c => c.username.toLowerCase() === username.toLowerCase() && c.password === password
    );

    if (!match) {
      if (errorEl) errorEl.textContent = "Invalid username or password.";
      return;
    }

    if (match.username.toLowerCase() !== expectedUsername) {
      if (errorEl) {
        errorEl.textContent = targetRole === "admin"
          ? "Please enter ITDA Admin credentials (admin / admin123)."
          : "Please enter Faculty credentials (teacher / teach123).";
      }
      return;
    }

    currentUser = {
      role: targetRole,
      username: match.username,
      displayName: targetRole === "admin" ? "Project Officer (PO - IAS Cadre)" : match.name,
      designation: match.role,
      authenticatedAt: new Date().toISOString()
    };

    saveToStorage();
    closeRoleAuthModal();
    setupUserShell();
    populateTopbarStudentDropdown();
    navigateTo("teacher-dashboard");
    toast(
      targetRole === "admin"
        ? "Authenticated as ITDA District Admin (Full Audit Oversight)"
        : "Authenticated as Faculty / Teacher (Full Attendance Authority)",
      "success"
    );
  } else {
    const roll = document.getElementById("roleAuthRollInput")?.value.trim() || "";
    const password = document.getElementById("roleAuthStudentPass")?.value.trim() || "";

    const student = students.find(s => String(s.rollNumber).toLowerCase() === roll.toLowerCase());
    if (!student) {
      if (errorEl) errorEl.textContent = `No student found with Roll Number "${roll}".`;
      return;
    }

    const validPass = student.password || "student123";
    if (password !== validPass) {
      if (errorEl) errorEl.textContent = `Incorrect password for Roll #${student.rollNumber}.`;
      return;
    }

    currentUser = {
      role: "student",
      rollNumber: student.rollNumber,
      displayName: student.name,
      studentData: student,
      authenticatedAt: new Date().toISOString()
    };

    saveToStorage();
    closeRoleAuthModal();
    setupUserShell();
    populateTopbarStudentDropdown();
    navigateTo("student-dashboard");
    toast(`Authenticated Student Roll #${student.rollNumber}: ${student.name}`, "success");
  }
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
      "manage_classes",
      "view_all_dossiers",
      "manage_academics",
      "reply_parent_conversation"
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
  parent: {
    id: "parent",
    name: "Parent (Child Roll-Based Access)",
    badge: "👪 Parent Guardian",
    permissions: [
      "view_child_performance",
      "message_faculty",
      "view_directory"
    ]
  },
  guest: {
    id: "guest",
    name: "Public Citizen / Guest",
    badge: "🏛️ Public Directory Access",
    permissions: [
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
      "edit_student",
      "delete_student",
      "approve_leave",
      "view_analytics",
      "export_reports",
      "view_directory",
      "manage_classes",
      "view_all_dossiers",
      "manage_academics",
      "manage_site_config",
      "manage_toppers",
      "admin_audit",
      "manage_officers",
      "refer_student",
      "reply_parent_conversation",
      "delete_parent_conversation"
    ]
  }
};

function hasPermission(permissionName) {
  if (!currentUser) return false;
  const role = currentUser.role || "student";
  const roleConfig = RBAC_ROLES[role];
  if (!roleConfig) return false;
  if (permissionName === "mark_attendance" && role !== "teacher") {
    return false;
  }
  return roleConfig.permissions.includes(permissionName);
}

function grantAdminAttendanceApproval() {
  showRbacDenied("Delegate Daily Attendance to ITDA Admin", "Teacher-Only Policy (ITDA Admin cannot mark attendance)");
}

function revokeAdminAttendanceApproval() {
  attendanceDelegation = { approvedByTeacher: false, approvedByName: "", approvedAt: "", reason: "" };
  saveToStorage();
  syncRbacAttendanceRow();
  renderAttendanceDelegationBanner();
}

function syncRbacAttendanceRow() {
  const cell = document.getElementById("rbacAdminAttendanceCell");
  if (!cell) return;
  cell.innerHTML = `<span class="badge badge-danger">✕ Restricted</span><div class="text-muted text-xs" style="margin-top:4px;">On-campus Teacher Only</div>`;
}

function renderAttendanceDelegationBanner() {
  const banner = document.getElementById("attendanceDelegationBanner");
  if (!banner || !currentUser) return;

  if (currentUser.role === "teacher") {
    banner.classList.remove("hidden");
    banner.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
        <div>
          <strong style="font-size:13.5px; color:#059669;">✅ Faculty / Teacher Attendance Authority</strong>
          <p class="text-xs text-muted" style="margin:2px 0 0 0;">
            Only Teachers physically present at the school/college with students can mark daily attendance (Present, Absent, Late).
          </p>
        </div>
        <span class="badge badge-success">Teacher Authorized</span>
      </div>
    `;
  } else if (currentUser.role === "admin") {
    banner.classList.remove("hidden");
    banner.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
        <div>
          <strong style="font-size:13.5px; color:#dc2626;">🔒 Attendance Marking Restricted — Teacher / Faculty Only</strong>
          <p class="text-xs text-muted" style="margin:2px 0 0 0;">
            ITDA Admin does not meet students on campus; only Teachers spending time with students at school/college can mark attendance. Register shown in read-only audit mode.
          </p>
        </div>
        <span class="badge badge-danger">Read-Only Audit</span>
      </div>
    `;
  } else {
    banner.classList.add("hidden");
  }
}

function showRbacDenied(actionName, requiredRole = "Faculty / Administration") {
  const modal = document.getElementById("rbacDeniedModal");
  const msgEl = document.getElementById("rbacDeniedMessage");
  const curRoleEl = document.getElementById("rbacDeniedCurrentRole");
  const reqRoleEl = document.getElementById("rbacDeniedRequiredRole");

  const currentRoleName = currentUser
    ? ((currentUser.role === "student" || currentUser.role === "parent")
        ? (`${currentUser.role === "parent" ? "Parent" : "Student"} (Roll #${currentUser.rollNumber} - ${currentUser.displayName})`)
        : RBAC_ROLES[currentUser.role]?.name)
    : "Guest";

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
    } else if (role === "parent") {
      roleEl.textContent = "Parent / Guardian of " + (currentUser.childName || "Student") + " (Roll #" + currentUser.rollNumber + ")";
    } else {
      roleEl.textContent = currentUser?.designation || roleConfig.name;
    }
  }
  if (badgeEl) badgeEl.textContent = roleConfig.badge;

  // Show ONLY the authenticated role's tile in RBAC Modal
  const tileFaculty = document.getElementById("tileFaculty");
  const tileStudent = document.getElementById("tileStudent");
  const tileParent = document.getElementById("tileParent");
  const tileAdmin = document.getElementById("tileAdmin");
  const switcherSection = document.getElementById("rbacRoleSwitcherSection");
  const studTileTitle = document.getElementById("rbacStudentTileTitle");
  const parentTileTitle = document.getElementById("rbacParentTileTitle");

  [tileFaculty, tileStudent, tileParent, tileAdmin].forEach(t => {
    t?.classList.remove("active-role");
    t?.classList.add("hidden");
  });

  if (role === "guest") {
    switcherSection?.classList.add("hidden");
  } else {
    switcherSection?.classList.remove("hidden");
    if (role === "teacher") {
      tileFaculty?.classList.remove("hidden");
      tileFaculty?.classList.add("active-role");
    } else if (role === "student") {
      tileStudent?.classList.remove("hidden");
      tileStudent?.classList.add("active-role");
      if (studTileTitle) studTileTitle.textContent = `Student (Roll #${currentUser.rollNumber})`;
    } else if (role === "parent") {
      tileParent?.classList.remove("hidden");
      tileParent?.classList.add("active-role");
      if (parentTileTitle) parentTileTitle.textContent = `Parent of Roll #${currentUser.rollNumber}`;
    } else if (role === "admin") {
      tileAdmin?.classList.remove("hidden");
      tileAdmin?.classList.add("active-role");
    }
  }

  if (role === "guest" && roleEl) {
    roleEl.textContent = "Public Read-Only Directory Access • ASR District (2026)";
  }

  const matrixSection = document.getElementById("rbacMatrixSection");
  if (matrixSection) {
    matrixSection.classList.toggle("hidden", role === "student");
  }

  syncRbacAttendanceRow();
  modal.showModal();
}

function closeRbacModal() {
  const modal = document.getElementById("rbacModal");
  if (modal) modal.close();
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
  const classmatesThead = document.getElementById("studentClassmatesThead");
  if (!classmatesTbody) return;
  classmatesTbody.innerHTML = "";

  const currentRoll = currentUser?.rollNumber;

  // Strict privacy: classmates show Roll #, Name, Class, Section only (no other students' private details)
  if (classmatesThead) {
    classmatesThead.innerHTML = `
      <tr>
        <th>Roll #</th>
        <th>Classmate Name</th>
        <th>Class / Branch</th>
        <th>Section</th>
        <th style="text-align:center;">Status / Action</th>
      </tr>
    `;
  }

  students.forEach(s => {
    const isCurrentStudent = String(s.rollNumber) === String(currentRoll);
    const highlightStyle = isCurrentStudent ? 'background: #f0fdf4; border-left: 3px solid #10b981;' : '';

    const tr = document.createElement("tr");
    if (highlightStyle) tr.setAttribute("style", highlightStyle);

    if (isCurrentStudent) {
      const stat = getStudentAttendanceStats(s.rollNumber);
      tr.innerHTML = `
        <td><span class="user-avatar" style="width:28px; height:28px; font-size:11px;background:#10b981; color:white;">#${escapeHtml(s.rollNumber)}</span></td>
        <td>
          <strong style="color:var(--text-main);">${escapeHtml(s.name)}</strong>
          <span class="badge badge-success" style="font-size:10px;">YOU (${stat.percentage}%)</span>
        </td>
        <td><span class="badge badge-subtle">${escapeHtml(s.className || 'B.Tech CS')}</span></td>
        <td><span class="badge badge-subtle">${escapeHtml(s.section || 'Sec-A')}</span></td>
        <td style="text-align:center;">
          <button type="button" class="btn btn-sm btn-outline-success" onclick="openDossierModal('${escapeHtml(s.rollNumber)}')" title="View My Dossier">
            <span>👁 My Dossier</span>
          </button>
        </td>
      `;
    } else {
      tr.innerHTML = `
        <td><span class="user-avatar" style="width:28px; height:28px; font-size:11px;">#${escapeHtml(s.rollNumber)}</span></td>
        <td><strong style="color:var(--text-main);">${escapeHtml(s.name)}</strong></td>
        <td><span class="badge badge-subtle">${escapeHtml(s.className || 'B.Tech CS')}</span></td>
        <td><span class="badge badge-subtle">${escapeHtml(s.section || 'Sec-A')}</span></td>
        <td style="text-align:center;"><span class="badge badge-subtle">Classmate</span></td>
      `;
    }
    classmatesTbody.appendChild(tr);
  });
}

// ========================================================
// STUDENT IMAGE & PDF UPLOAD ENGINE (FILES / GALLERY / CAMERA / PDF)
// ========================================================
function resetStudentMediaDraft(mode, initialPhoto = "", initialPdf = null) {
  stopStudentCamera(mode);
  studentMediaDraft[mode] = {
    photo: initialPhoto || "",
    documentPdf: initialPdf ? { ...initialPdf } : null
  };
  ["Files", "Gallery", "Camera", "Pdf"].forEach(suffix => {
    const inp = document.getElementById(`${mode}${suffix}Input`);
    if (inp) inp.value = "";
  });
  renderStudentMediaDraft(mode);
}

function renderStudentMediaDraft(mode) {
  const draft = studentMediaDraft[mode] || { photo: "", documentPdf: null };
  const photoBox = document.getElementById(`${mode}PhotoPreview`);
  const pdfBox = document.getElementById(`${mode}PdfPreview`);

  if (photoBox) {
    if (draft.photo) {
      photoBox.innerHTML = `
        <img src="${draft.photo}" alt="Student Photo Preview">
        <button type="button" class="photo-remove-btn" onclick="removeStudentDraftPhoto('${mode}')" title="Remove Photo">✕</button>
      `;
    } else {
      photoBox.innerHTML = `
        <span class="photo-placeholder-icon">👤</span>
        <span class="photo-placeholder-text">No Photo</span>
      `;
    }
  }

  if (pdfBox) {
    if (draft.documentPdf && draft.documentPdf.dataUrl) {
      const sizeKb = Math.max(1, Math.round((draft.documentPdf.size || 0) / 1024));
      pdfBox.classList.remove("hidden");
      pdfBox.innerHTML = `
        <span class="student-pdf-name" title="${escapeHtml(draft.documentPdf.name)}">📄 ${escapeHtml(draft.documentPdf.name)} (${sizeKb} KB)</span>
        <div style="display:flex; gap:6px; flex-shrink:0;">
          <button type="button" class="btn btn-sm btn-outline" onclick="openDraftPdf('${mode}')">View</button>
          <button type="button" class="btn btn-sm btn-ghost-danger" onclick="removeStudentDraftPdf('${mode}')" title="Remove PDF">✕</button>
        </div>
      `;
    } else {
      pdfBox.classList.add("hidden");
      pdfBox.innerHTML = "";
    }
  }
}

function triggerStudentMediaPicker(mode, source) {
  stopStudentCamera(mode);
  const inputMap = {
    files: `${mode}FilesInput`,
    gallery: `${mode}GalleryInput`,
    camera: `${mode}CameraInput`,
    pdf: `${mode}PdfInput`
  };
  const input = document.getElementById(inputMap[source]);
  if (!input) return;
  input.value = "";
  input.click();
}

function handleStudentMediaSelected(mode, input, source) {
  const file = input?.files?.[0];
  if (!file) return;

  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  const isImage = file.type.startsWith("image/");

  if (source === "pdf" && !isPdf) {
    toast("Please choose a valid PDF (.pdf) file.", "danger");
    return;
  }
  if ((source === "gallery" || source === "camera") && !isImage) {
    toast("Please choose a valid image file (JPG, PNG, WEBP).", "danger");
    return;
  }
  if (!isImage && !isPdf) {
    toast("Unsupported file type. Choose an image or PDF file.", "danger");
    return;
  }

  if (isPdf) {
    const maxPdfBytes = 2 * 1024 * 1024; // 2 MB limit for localStorage persistence
    if (file.size > maxPdfBytes) {
      toast("PDF exceeds 2 MB limit for browser storage. Please choose a smaller PDF.", "danger");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      studentMediaDraft[mode].documentPdf = {
        name: file.name,
        size: file.size,
        dataUrl: String(reader.result || "")
      };
      renderStudentMediaDraft(mode);
      toast(`Attached PDF: ${file.name}`, "success");
    };
    reader.readAsDataURL(file);
    return;
  }

  // Image: resize & compress before saving into draft
  compressImageFileToDataUrl(file)
    .then(dataUrl => {
      studentMediaDraft[mode].photo = dataUrl;
      renderStudentMediaDraft(mode);
      toast(`Student photo added from ${source}.`, "success");
    })
    .catch(() => {
      toast("Could not process the selected image.", "danger");
    });
}

function compressImageFileToDataUrl(file, maxDim = 480, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

async function openStudentCamera(mode) {
  const camBox = document.getElementById(`${mode}CameraBox`);
  const videoEl = document.getElementById(`${mode}CameraVideo`);

  // Fallback to native file-capture input if live getUserMedia isn't available
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !camBox || !videoEl) {
    triggerStudentMediaPicker(mode, "camera");
    return;
  }

  try {
    stopStudentCamera(mode);
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false
    });
    activeCameraStreams[mode] = stream;
    videoEl.srcObject = stream;
    camBox.classList.remove("hidden");
  } catch (err) {
    // Fallback to device camera input when live webcam access is unavailable/blocked
    triggerStudentMediaPicker(mode, "camera");
  }
}

function captureStudentCameraPhoto(mode) {
  const videoEl = document.getElementById(`${mode}CameraVideo`);
  if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
    toast("Camera is still initializing. Please try again.", "info");
    return;
  }

  const maxDim = 480;
  const scale = Math.min(1, maxDim / Math.max(videoEl.videoWidth, videoEl.videoHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(videoEl.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(videoEl.videoHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
  studentMediaDraft[mode].photo = canvas.toDataURL("image/jpeg", 0.85);
  stopStudentCamera(mode);
  renderStudentMediaDraft(mode);
  toast("Captured student photo from camera!", "success");
}

function stopStudentCamera(mode) {
  const stream = activeCameraStreams[mode];
  if (stream && typeof stream.getTracks === "function") {
    stream.getTracks().forEach(track => track.stop());
  }
  activeCameraStreams[mode] = null;
  const videoEl = document.getElementById(`${mode}CameraVideo`);
  if (videoEl) videoEl.srcObject = null;
  const camBox = document.getElementById(`${mode}CameraBox`);
  if (camBox) camBox.classList.add("hidden");
}

function removeStudentDraftPhoto(mode) {
  studentMediaDraft[mode].photo = "";
  renderStudentMediaDraft(mode);
}

function removeStudentDraftPdf(mode) {
  studentMediaDraft[mode].documentPdf = null;
  renderStudentMediaDraft(mode);
}

function openDraftPdf(mode) {
  const doc = studentMediaDraft[mode]?.documentPdf;
  if (doc) openDataUrlPdf(doc.dataUrl, doc.name);
}

function openStudentPdf(rollNumber) {
  if (currentUser && currentUser.role === "student" && String(rollNumber) !== String(currentUser.rollNumber)) {
    showRbacDenied(`View Student PDF (Roll #${rollNumber})`, `Faculty / Admin or Student Roll #${currentUser.rollNumber}`);
    return;
  }
  const student = students.find(s => String(s.rollNumber) === String(rollNumber));
  if (!student || !student.documentPdf?.dataUrl) {
    toast("No PDF document attached for this student.", "info");
    return;
  }
  openDataUrlPdf(student.documentPdf.dataUrl, student.documentPdf.name || `Student_${rollNumber}.pdf`);
}

function openDataUrlPdf(dataUrl, fileName = "document.pdf") {
  if (!String(dataUrl || "").startsWith("data:application/pdf")) {
    toast("Invalid PDF attachment.", "danger");
    return;
  }
  try {
    const base64 = dataUrl.split(",")[1] || "";
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: "application/pdf" });
    const blobUrl = URL.createObjectURL(blob);
    const opened = window.open(blobUrl, "_blank", "noopener");
    if (!opened) {
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = fileName;
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  } catch (e) {
    toast("Could not open PDF document.", "danger");
  }
}

// ========================================================
// DYNAMIC SUBJECTS, MARKS & GRADES ENGINE (FACULTY / ADMIN)
// ========================================================
function seedDefaultSubjects() {
  subjects = [
    { code: "CS-301", title: "Data Structures & Algorithms", faculty: "Dr. K. Srinivas", maxMarks: 100, variance: 4 },
    { code: "CS-302", title: "Database Management Systems", faculty: "Prof. Ananya Sen", maxMarks: 100, variance: -2 },
    { code: "CS-303", title: "Computer Networks & Protocols", faculty: "Dr. P. Ramesh", maxMarks: 100, variance: 1 },
    { code: "CS-304", title: "Operating Systems & Linux", faculty: "Prof. S. Verma", maxMarks: 100, variance: -5 },
    { code: "CS-305", title: "Software Engineering & Agile", faculty: "Dr. M. Lakshmi", maxMarks: 100, variance: 3 },
    { code: "CS-306", title: "Full-Stack Web Development Lab", faculty: "Prof. T. Reddy", maxMarks: 100, variance: 6 }
  ];
}

function seedDefaultMarks() {
  marks = {};
  students.forEach(s => {
    const rollNum = Number(s.rollNumber) || 1;
    marks[s.rollNumber] = {};
    subjects.forEach((sub, idx) => {
      const internal = 18 + ((rollNum * 3 + idx * 5) % 12); // 18 - 29
      const external = 42 + ((rollNum * 7 + idx * 11) % 27); // 42 - 68
      marks[s.rollNumber][sub.code] = { internal, external };
    });
  });
}

function computeGradeFromPercent(pct) {
  if (pct >= 90) return "O";
  if (pct >= 80) return "A+";
  if (pct >= 70) return "A";
  if (pct >= 60) return "B+";
  if (pct >= 50) return "B";
  if (pct >= 40) return "C";
  return "F";
}

function getStudentMarksAverage(rollNumber) {
  if (!subjects || subjects.length === 0) return 0;
  let totalObtained = 0;
  let totalMax = 0;
  subjects.forEach(sub => {
    const m = (marks[rollNumber] && marks[rollNumber][sub.code]) || { internal: 0, external: 0 };
    const maxM = Number(sub.maxMarks) || 100;
    totalObtained += Math.min(maxM, (Number(m.internal) || 0) + (Number(m.external) || 0));
    totalMax += maxM;
  });
  return totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;
}

function renderManageAcademics() {
  if (!hasPermission("manage_academics")) {
    showRbacDenied("Manage Subjects & Student Marks", "Faculty / ITDA Admin");
    return;
  }

  const tbody = document.getElementById("subjectsManageTbody");
  const countBadge = document.getElementById("subjectsCountBadge");
  const subjectSelect = document.getElementById("marksSubjectSelect");

  if (countBadge) countBadge.textContent = `${subjects.length} Subjects`;

  if (tbody) {
    tbody.innerHTML = "";
    subjects.forEach(sub => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><b>${escapeHtml(sub.code)}</b></td>
        <td>${escapeHtml(sub.title)}</td>
        <td>${escapeHtml(sub.faculty)}</td>
        <td><span class="badge badge-subtle">${Number(sub.maxMarks) || 100}</span></td>
        <td style="text-align:center;">
          <div style="display:flex; gap:6px; justify-content:center;">
            <button type="button" class="btn btn-sm btn-outline" onclick="editSubject('${escapeHtml(sub.code)}')">✏️</button>
            <button type="button" class="btn btn-sm btn-ghost-danger" onclick="deleteSubject('${escapeHtml(sub.code)}')">🗑</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });
  }

  if (subjectSelect) {
    const prevVal = subjectSelect.value;
    subjectSelect.innerHTML = "";
    subjects.forEach(sub => {
      const opt = document.createElement("option");
      opt.value = sub.code;
      opt.textContent = `${sub.code} — ${sub.title}`;
      subjectSelect.appendChild(opt);
    });
    if (prevVal && subjects.some(s => s.code === prevVal)) {
      subjectSelect.value = prevVal;
    }
  }

  renderMarksEntryTable();
}

function handleAddOrUpdateSubject(event) {
  event.preventDefault();
  if (!hasPermission("manage_academics")) {
    showRbacDenied("Manage Subjects", "Faculty / ITDA Admin");
    return;
  }

  const editCode = document.getElementById("subjectEditCode")?.value.trim() || "";
  const code = document.getElementById("subjectCodeInput")?.value.trim().toUpperCase() || "";
  const title = document.getElementById("subjectTitleInput")?.value.trim() || "";
  const faculty = document.getElementById("subjectFacultyInput")?.value.trim() || "";
  const maxMarks = Math.max(20, Math.min(200, Number(document.getElementById("subjectMaxMarksInput")?.value) || 100));

  if (!code || !title || !faculty) return;

  if (editCode) {
    const idx = subjects.findIndex(s => s.code === editCode);
    if (idx !== -1) {
      subjects[idx] = { ...subjects[idx], code, title, faculty, maxMarks };
      if (editCode !== code) {
        students.forEach(st => {
          if (marks[st.rollNumber] && marks[st.rollNumber][editCode]) {
            marks[st.rollNumber][code] = marks[st.rollNumber][editCode];
            delete marks[st.rollNumber][editCode];
          }
        });
      }
      toast(`Updated subject ${code} — ${title}.`, "success");
    }
  } else {
    if (subjects.some(s => s.code.toLowerCase() === code.toLowerCase())) {
      toast(`Subject code "${code}" already exists.`, "danger");
      return;
    }
    subjects.push({ code, title, faculty, maxMarks, variance: 0 });
    toast(`Added subject ${code} — ${title}.`, "success");
  }

  saveToStorage();
  resetSubjectForm();
  renderManageAcademics();
}

function editSubject(code) {
  if (!hasPermission("manage_academics")) {
    showRbacDenied("Edit Subject", "Faculty / ITDA Admin");
    return;
  }
  const sub = subjects.find(s => s.code === code);
  if (!sub) return;
  document.getElementById("subjectEditCode").value = sub.code;
  document.getElementById("subjectCodeInput").value = sub.code;
  document.getElementById("subjectTitleInput").value = sub.title;
  document.getElementById("subjectFacultyInput").value = sub.faculty;
  document.getElementById("subjectMaxMarksInput").value = sub.maxMarks || 100;
  document.getElementById("subjectSaveBtn").textContent = "Save Subject";
  document.getElementById("subjectCancelEditBtn")?.classList.remove("hidden");
}

function resetSubjectForm() {
  document.getElementById("subjectEditCode").value = "";
  document.getElementById("subjectManageForm")?.reset();
  const maxInp = document.getElementById("subjectMaxMarksInput");
  if (maxInp) maxInp.value = "100";
  const saveBtn = document.getElementById("subjectSaveBtn");
  if (saveBtn) saveBtn.textContent = "+ Add Subject";
  document.getElementById("subjectCancelEditBtn")?.classList.add("hidden");
}

function deleteSubject(code) {
  if (!hasPermission("manage_academics")) {
    showRbacDenied("Delete Subject", "Faculty / ITDA Admin");
    return;
  }
  if (!confirm(`Delete subject "${code}" and its marks entries?`)) return;
  subjects = subjects.filter(s => s.code !== code);
  students.forEach(st => {
    if (marks[st.rollNumber]) delete marks[st.rollNumber][code];
  });
  saveToStorage();
  renderManageAcademics();
  toast(`Deleted subject ${code}.`, "info");
}

function renderMarksEntryTable() {
  const tbody = document.getElementById("marksEntryTbody");
  const subCode = document.getElementById("marksSubjectSelect")?.value || subjects[0]?.code;
  if (!tbody || !subCode) return;

  const sub = subjects.find(s => s.code === subCode);
  const maxMarks = Number(sub?.maxMarks) || 100;
  const query = document.getElementById("marksSearchInput")?.value.trim().toLowerCase() || "";
  tbody.innerHTML = "";

  const filtered = students.filter(s => {
    if (!query) return true;
    return String(s.rollNumber).toLowerCase().includes(query) || String(s.name).toLowerCase().includes(query);
  });

  filtered.forEach(s => {
    const rec = (marks[s.rollNumber] && marks[s.rollNumber][subCode]) || { internal: 0, external: 0 };
    const total = Math.min(maxMarks, (Number(rec.internal) || 0) + (Number(rec.external) || 0));
    const pct = Math.round((total / maxMarks) * 100);
    const grade = computeGradeFromPercent(pct);

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><b>#${escapeHtml(s.rollNumber)}</b></td>
      <td><strong>${escapeHtml(s.name)}</strong></td>
      <td style="text-align:center;">
        <input type="number" class="marks-input-sm" id="mkInt_${escapeHtml(s.rollNumber)}" value="${Number(rec.internal) || 0}" min="0" max="30">
      </td>
      <td style="text-align:center;">
        <input type="number" class="marks-input-sm" id="mkExt_${escapeHtml(s.rollNumber)}" value="${Number(rec.external) || 0}" min="0" max="70">
      </td>
      <td style="text-align:center;"><b>${total} / ${maxMarks}</b></td>
      <td style="text-align:center;"><span class="badge ${pct >= 40 ? 'badge-success' : 'badge-danger'}">${grade}</span></td>
      <td style="text-align:center;">
        <button type="button" class="btn btn-sm btn-outline-success" onclick="saveStudentSubjectMarks('${escapeHtml(s.rollNumber)}', '${escapeHtml(subCode)}')">Save</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function saveStudentSubjectMarks(rollNumber, subCode) {
  if (!hasPermission("manage_academics")) {
    showRbacDenied("Modify Student Marks", "Faculty / ITDA Admin");
    return;
  }
  const intVal = Math.max(0, Math.min(30, Number(document.getElementById(`mkInt_${rollNumber}`)?.value) || 0));
  const extVal = Math.max(0, Math.min(70, Number(document.getElementById(`mkExt_${rollNumber}`)?.value) || 0));

  if (!marks[rollNumber]) marks[rollNumber] = {};
  marks[rollNumber][subCode] = { internal: intVal, external: extVal };
  saveToStorage();
  renderMarksEntryTable();
  toast(`Saved marks for Roll #${rollNumber} (${subCode}): ${intVal + extVal}`, "success");
}

function exportMarksCSV() {
  if (!hasPermission("export_reports")) {
    showRbacDenied("Export Student Marks CSV", "Faculty / ITDA Admin");
    return;
  }
  const header = ["Roll Number", "Student Name", ...subjects.map(s => `${s.code} Total`), "Overall Marks %"];
  const rows = [header];
  students.forEach(s => {
    const subScores = subjects.map(sub => {
      const m = (marks[s.rollNumber] && marks[s.rollNumber][sub.code]) || { internal: 0, external: 0 };
      return (Number(m.internal) || 0) + (Number(m.external) || 0);
    });
    rows.push([s.rollNumber, s.name, ...subScores, `${getStudentMarksAverage(s.rollNumber)}%`]);
  });
  exportArrayToCSV(rows, `student_marks_report_${todayDateString()}.csv`);
}

// ========================================================
// ITDA ADMIN WEBSITE CONTROL STUDIO & TOPPERS ENGINE
// ========================================================
function seedDefaultToppers() {
  const s1 = students[0];
  const s2 = students[1];
  const s3 = students[2];
  toppers = [
    s1 ? { id: "TP-1", rollNumber: s1.rollNumber, rankLabel: "🥇 1st Rank", note: "94% Marks • Academic Excellence", featured: true } : null,
    s2 ? { id: "TP-2", rollNumber: s2.rollNumber, rankLabel: "🥈 2nd Rank", note: "91% Marks • Honor Roll", featured: true } : null,
    s3 ? { id: "TP-3", rollNumber: s3.rollNumber, rankLabel: "🥉 3rd Rank", note: "89% Marks • 100% Discipline", featured: true } : null
  ].filter(Boolean);
}

function hexToRgba(hex, alpha = 1) {
  const clean = String(hex || "#4f46e5").replace("#", "");
  if (clean.length !== 6) return `rgba(79, 70, 229, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function darkenHex(hex, amount = 22) {
  const clean = String(hex || "#4f46e5").replace("#", "");
  if (clean.length !== 6) return "#4338ca";
  const r = Math.max(0, parseInt(clean.slice(0, 2), 16) - amount);
  const g = Math.max(0, parseInt(clean.slice(2, 4), 16) - amount);
  const b = Math.max(0, parseInt(clean.slice(4, 6), 16) - amount);
  return `#${[r, g, b].map(x => x.toString(16).padStart(2, "0")).join("")}`;
}

function applySiteConfig() {
  const cfg = {
    ...DEFAULT_SITE_CONFIG,
    ...siteConfig,
    dashboardSectionOrder: Array.isArray(siteConfig?.dashboardSectionOrder) && siteConfig.dashboardSectionOrder.length
      ? siteConfig.dashboardSectionOrder
      : [...DEFAULT_SITE_CONFIG.dashboardSectionOrder],
    dashboardHiddenSections: Array.isArray(siteConfig?.dashboardHiddenSections)
      ? siteConfig.dashboardHiddenSections
      : []
  };
  const root = document.documentElement;
  if (root && root.style) {
    root.style.setProperty("--primary", cfg.primaryColor);
    root.style.setProperty("--primary-hover", darkenHex(cfg.primaryColor, 20));
    root.style.setProperty("--primary-light", hexToRgba(cfg.primaryColor, 0.12));
    root.style.setProperty("--primary-border", hexToRgba(cfg.primaryColor, 0.3));
    if (cfg.themeMode !== "dark") {
      root.style.setProperty("--bg-app", cfg.bgColor || "#f8fafc");
    }
    root.style.setProperty("--font-main", cfg.fontFamily);
    root.style.setProperty("--base-font-size", cfg.fontSize || "14px");
    root.style.setProperty("--radius-lg", cfg.cardRadius || "16px");
    root.style.setProperty("--app-bg-image", cfg.bgImage ? `url("${cfg.bgImage}")` : "none");
    root.style.setProperty("--card-bg-color", cfg.cardBgColor || "#ffffff");
    root.style.setProperty("--card-glass-bg", hexToRgba(cfg.cardBgColor || "#ffffff", 0.84));
    root.style.setProperty("--card-bg-image", cfg.cardBgImage ? `url("${cfg.cardBgImage}")` : "none");
  }

  if (document.body) {
    document.body.setAttribute("data-theme-mode", cfg.themeMode || "light");
    document.body.setAttribute("data-sidebar-theme", cfg.sidebarTheme || "light");
    document.body.setAttribute("data-sidebar-pos", cfg.sidebarPos || "left");
    document.body.setAttribute("data-layout-density", cfg.layoutDensity || "standard");
    document.body.setAttribute("data-card-style", cfg.cardBgStyle || "solid");
    document.body.setAttribute("data-kpi-layout", cfg.kpiLayout || "4-col");
    document.body.setAttribute("data-analytics-layout", cfg.analyticsLayout || "2-col");
    document.body.setAttribute("data-split-layout", cfg.splitLayout || "2-col");
  }

  const brandTitleEl = document.getElementById("topbarBrandTitle");
  const brandSubEl = document.getElementById("topbarBrandSub");
  const brandLogoEl = document.getElementById("topbarBrandLogo");
  const bannerSealEl = document.getElementById("itdaBannerSealImg");
  const tickerEl = document.getElementById("itdaBannerTickerText");
  const bannerCard = document.getElementById("itdaBannerCard");
  const teacherToppers = document.getElementById("teacherToppersSpotlight");
  const studentToppers = document.getElementById("studentToppersSpotlight");

  if (brandTitleEl) brandTitleEl.textContent = cfg.brandTitle || "ITDA Paderu";
  if (brandSubEl) brandSubEl.textContent = cfg.brandSub || "ASR District • 2026";
  if (brandLogoEl && cfg.logoImage) brandLogoEl.src = cfg.logoImage;
  if (bannerSealEl && cfg.bannerImage) bannerSealEl.src = cfg.bannerImage;
  if (tickerEl) tickerEl.textContent = cfg.tickerText || DEFAULT_SITE_CONFIG.tickerText;

  if (bannerCard) bannerCard.classList.toggle("hidden", cfg.showBanner === false || cfg.dashboardHiddenSections.includes("banner"));
  if (teacherToppers) teacherToppers.classList.toggle("hidden", cfg.showToppers === false || cfg.dashboardHiddenSections.includes("toppers"));
  if (studentToppers) studentToppers.classList.toggle("hidden", cfg.showToppers === false);

  // Apply Dashboard Section Ordering & Visibility for KPI, Analytics, Split & Roster
  const sectionIdMap = {
    banner: "itdaBannerCard",
    toppers: "teacherToppersSpotlight",
    kpi: "dashKpiSection",
    analytics: "dashAnalyticsSection",
    split: "dashSplitSection",
    roster: "dashRosterSection"
  };

  cfg.dashboardSectionOrder.forEach((key, idx) => {
    const el = document.getElementById(sectionIdMap[key]);
    if (!el) return;
    if (el.style) el.style.order = String(idx + 1);
    if (key !== "banner" && key !== "toppers") {
      el.classList.toggle("hidden", cfg.dashboardHiddenSections.includes(key));
    }
  });

  // Sync dashboard inline customizer controls
  const syncVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  syncVal("dashCardBgColor", cfg.cardBgColor || "#ffffff");
  syncVal("dashCardBgStyle", cfg.cardBgStyle || "solid");
  syncVal("dashKpiLayout", cfg.kpiLayout || "4-col");
  syncVal("dashAnalyticsLayout", cfg.analyticsLayout || "2-col");
  syncVal("dashSplitLayout", cfg.splitLayout || "2-col");
  syncVal("dashCardRadius", cfg.cardRadius || "16px");
  renderDashSectionOrderList();
}

function renderItdaControlStudio() {
  if (!hasPermission("manage_site_config")) {
    showRbacDenied("Operate ITDA Website Control Studio", "ITDA District Admin Only");
    return;
  }

  const cfg = { ...DEFAULT_SITE_CONFIG, ...siteConfig };
  const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
  const setCheck = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };

  setVal("cfgPrimaryColor", cfg.primaryColor);
  setVal("cfgBgColor", cfg.bgColor);
  setVal("cfgThemeMode", cfg.themeMode);
  setVal("cfgSidebarTheme", cfg.sidebarTheme);
  setVal("cfgFontFamily", cfg.fontFamily);
  setVal("cfgFontSize", cfg.fontSize);
  setVal("cfgSidebarPos", cfg.sidebarPos);
  setVal("cfgLayoutDensity", cfg.layoutDensity);
  setVal("cfgCardRadius", cfg.cardRadius);
  setVal("cfgCardBgColor", cfg.cardBgColor || "#ffffff");
  setVal("cfgCardBgStyle", cfg.cardBgStyle || "solid");
  setVal("cfgKpiLayout", cfg.kpiLayout || "4-col");
  setVal("cfgAnalyticsLayout", cfg.analyticsLayout || "2-col");
  setVal("cfgSplitLayout", cfg.splitLayout || "2-col");
  setVal("cfgBrandTitle", cfg.brandTitle);
  setVal("cfgBrandSub", cfg.brandSub);
  setVal("cfgTickerText", cfg.tickerText);
  setCheck("cfgShowBanner", cfg.showBanner !== false);
  setCheck("cfgShowToppers", cfg.showToppers !== false);

  const topperSel = document.getElementById("topperStudentSelect");
  if (topperSel) {
    topperSel.innerHTML = "";
    students.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s.rollNumber;
      opt.textContent = `Roll #${s.rollNumber} - ${s.name} (Marks: ${getStudentMarksAverage(s.rollNumber)}%)`;
      topperSel.appendChild(opt);
    });
  }

  renderToppersManageTable();
}

function toggleDashCustomizerDrawer() {
  if (!hasPermission("manage_site_config")) {
    showRbacDenied("Customize Dashboard Cards & Layout", "ITDA District Admin Only");
    return;
  }
  const drawer = document.getElementById("adminDashCustomizerDrawer");
  if (drawer) {
    drawer.classList.toggle("hidden");
    renderDashSectionOrderList();
  }
}

function clearSiteCardBgImage() {
  if (!hasPermission("manage_site_config")) {
    showRbacDenied("Clear Card Background Image", "ITDA District Admin Only");
    return;
  }
  siteConfig.cardBgImage = "";
  saveToStorage();
  applySiteConfig();
  toast("Cleared custom background image from all cards.", "info");
}

function renderDashSectionOrderList() {
  const listEl = document.getElementById("dashSectionOrderList");
  if (!listEl) return;
  const order = Array.isArray(siteConfig?.dashboardSectionOrder) && siteConfig.dashboardSectionOrder.length
    ? siteConfig.dashboardSectionOrder
    : DEFAULT_SITE_CONFIG.dashboardSectionOrder;
  const hidden = Array.isArray(siteConfig?.dashboardHiddenSections) ? siteConfig.dashboardHiddenSections : [];
  const labels = {
    banner: "ITDA Banner",
    toppers: "Toppers List",
    kpi: "KPI Cards",
    analytics: "Charts & Alert",
    split: "Records & Actions",
    roster: "Enrolled Roster"
  };

  listEl.innerHTML = "";
  order.forEach((key, idx) => {
    const isHidden = hidden.includes(key) || (key === "banner" && siteConfig.showBanner === false) || (key === "toppers" && siteConfig.showToppers === false);
    const chip = document.createElement("div");
    chip.className = "dash-order-chip";
    chip.innerHTML = `
      <span>${idx + 1}. ${escapeHtml(labels[key] || key)}</span>
      <button type="button" onclick="moveDashboardSection('${escapeHtml(key)}', -1)" title="Move Earlier" ${idx === 0 ? "disabled" : ""}>◀</button>
      <button type="button" onclick="moveDashboardSection('${escapeHtml(key)}', 1)" title="Move Later" ${idx === order.length - 1 ? "disabled" : ""}>▶</button>
      <button type="button" onclick="toggleDashboardSectionVisibility('${escapeHtml(key)}')" title="Toggle Card Visibility">${isHidden ? "Show" : "Hide"}</button>
    `;
    listEl.appendChild(chip);
  });
}

function moveDashboardSection(sectionKey, direction) {
  if (!hasPermission("manage_site_config")) {
    showRbacDenied("Reorder Dashboard Cards", "ITDA District Admin Only");
    return;
  }
  const order = Array.isArray(siteConfig.dashboardSectionOrder) && siteConfig.dashboardSectionOrder.length
    ? [...siteConfig.dashboardSectionOrder]
    : [...DEFAULT_SITE_CONFIG.dashboardSectionOrder];
  const idx = order.indexOf(sectionKey);
  const newIdx = idx + direction;
  if (idx === -1 || newIdx < 0 || newIdx >= order.length) return;
  [order[idx], order[newIdx]] = [order[newIdx], order[idx]];
  siteConfig.dashboardSectionOrder = order;
  saveToStorage();
  applySiteConfig();
  toast("Updated dashboard card order!", "success");
}

function toggleDashboardSectionVisibility(sectionKey) {
  if (!hasPermission("manage_site_config")) {
    showRbacDenied("Show/Hide Dashboard Card", "ITDA District Admin Only");
    return;
  }
  const hidden = Array.isArray(siteConfig.dashboardHiddenSections) ? [...siteConfig.dashboardHiddenSections] : [];
  const exists = hidden.includes(sectionKey);
  if (exists) {
    siteConfig.dashboardHiddenSections = hidden.filter(k => k !== sectionKey);
    if (sectionKey === "banner") siteConfig.showBanner = true;
    if (sectionKey === "toppers") siteConfig.showToppers = true;
  } else {
    hidden.push(sectionKey);
    siteConfig.dashboardHiddenSections = hidden;
    if (sectionKey === "banner") siteConfig.showBanner = false;
    if (sectionKey === "toppers") siteConfig.showToppers = false;
  }
  saveToStorage();
  applySiteConfig();
  toast("Updated dashboard card visibility!", "success");
}

function updateSiteConfigField(key, value) {
  if (!hasPermission("manage_site_config")) {
    showRbacDenied("Modify Website Theme / Layout", "ITDA District Admin Only");
    return;
  }
  siteConfig[key] = value;
  saveToStorage();
  applySiteConfig();
  if (key === "primaryColor") {
    const colorInp = document.getElementById("cfgPrimaryColor");
    if (colorInp) colorInp.value = value;
  } else if (key === "cardBgColor") {
    const c1 = document.getElementById("cfgCardBgColor");
    const c2 = document.getElementById("dashCardBgColor");
    if (c1) c1.value = value;
    if (c2) c2.value = value;
  }
  toast("Updated portal appearance & layout!", "success");
}

function handleSiteImageUpload(input, targetKey) {
  if (!hasPermission("manage_site_config")) {
    showRbacDenied("Update Portal Images", "ITDA District Admin Only");
    return;
  }
  const file = input?.files?.[0];
  if (!file || !file.type.startsWith("image/")) {
    toast("Please choose a valid image file.", "danger");
    return;
  }
  const maxDim = (targetKey === "bgImage" || targetKey === "cardBgImage") ? 1280 : 480;
  compressImageFileToDataUrl(file, maxDim, 0.8)
    .then(dataUrl => {
      siteConfig[targetKey] = dataUrl;
      saveToStorage();
      applySiteConfig();
      toast("Updated website image!", "success");
    })
    .catch(() => toast("Could not load selected image.", "danger"));
}

function clearSiteBgImage() {
  if (!hasPermission("manage_site_config")) {
    showRbacDenied("Clear Background Image", "ITDA District Admin Only");
    return;
  }
  siteConfig.bgImage = "";
  saveToStorage();
  applySiteConfig();
  toast("Cleared custom portal background image.", "info");
}

function resetSiteConfigDefaults() {
  if (!hasPermission("manage_site_config")) {
    showRbacDenied("Reset Website Defaults", "ITDA District Admin Only");
    return;
  }
  siteConfig = {
    ...DEFAULT_SITE_CONFIG,
    dashboardSectionOrder: [...DEFAULT_SITE_CONFIG.dashboardSectionOrder],
    dashboardHiddenSections: []
  };
  saveToStorage();
  applySiteConfig();
  renderItdaControlStudio();
  toast("Restored default ITDA portal colors, card backgrounds, fonts & layout.", "info");
}

function renderToppersSpotlight(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";

  const featured = toppers.filter(t => t.featured !== false);
  if (featured.length === 0) {
    container.innerHTML = `<p class="text-muted text-sm">No highlighted toppers configured yet.</p>`;
    return;
  }

  featured.forEach(t => {
    const st = students.find(s => String(s.rollNumber) === String(t.rollNumber));
    const displayName = st ? st.name : `Roll #${t.rollNumber}`;
    const photo = st?.photo || "";
    const marksPct = getStudentMarksAverage(t.rollNumber);
    const attPct = getStudentAttendanceStats(t.rollNumber).percentage;
    const card = document.createElement("div");
    card.className = "topper-badge-card";
    card.setAttribute("role", "button");
    card.setAttribute("tabindex", "0");
    card.setAttribute("title", `Tap to view all details for ${displayName}`);
    card.setAttribute("onclick", `openTopperDetailsModal('${escapeHtml(t.id)}', '${escapeHtml(t.rollNumber)}')`);
    card.setAttribute("onkeydown", `if(event.key==='Enter'||event.key===' '){event.preventDefault();openTopperDetailsModal('${escapeHtml(t.id)}','${escapeHtml(t.rollNumber)}');}`);
    card.onclick = () => openTopperDetailsModal(t.id, t.rollNumber);
    card.innerHTML = `
      <div class="topper-avatar">
        ${photo ? `<img src="${photo}" alt="${escapeHtml(displayName)}" class="student-avatar-img">` : escapeHtml(displayName.charAt(0))}
      </div>
      <div class="topper-meta">
        <span class="topper-rank-pill">${escapeHtml(t.rankLabel)}</span>
        <h4>${escapeHtml(displayName)} <span class="text-xs text-muted">(#${escapeHtml(t.rollNumber)})</span></h4>
        <p>${escapeHtml(t.note || `${marksPct}% Marks • ${attPct}% Attendance`)}</p>
        <span class="topper-view-pill">View All Details →</span>
      </div>
    `;
    container.appendChild(card);
  });
}

function openTopperDetailsModal(topperId, rollNumber) {
  const modal = document.getElementById("topperDetailsModal");
  const content = document.getElementById("topperDetailsContent");
  if (!modal || !content) return;

  const topperEntry = toppers.find(t => String(t.id) === String(topperId))
    || toppers.find(t => String(t.rollNumber) === String(rollNumber))
    || { id: topperId || "", rollNumber: String(rollNumber || ""), rankLabel: "🏆 ITDA Merit Topper", note: "Academic & Attendance Excellence" };
  const targetRoll = String(topperEntry.rollNumber || rollNumber || "");
  const st = students.find(s => String(s.rollNumber) === targetRoll);
  if (!st) {
    toast(`Topper record for Roll #${targetRoll} not found.`, "warning");
    return;
  }

  const stat = getStudentAttendanceStats(st.rollNumber);
  const marksAvg = getStudentMarksAverage(st.rollNumber);
  const marksGrade = computeGradeFromPercent(marksAvg);
  const isStaff = currentUser && (currentUser.role === "teacher" || currentUser.role === "admin");
  const isOwnAccount = currentUser && String(currentUser.rollNumber || "") === String(st.rollNumber);
  const canViewPrivate = Boolean(isStaff || isOwnAccount);

  document.getElementById("topperDetailsTitle").textContent = `${topperEntry.rankLabel} — ${st.name}`;
  document.getElementById("topperDetailsSubtitle").textContent = `Roll #${st.rollNumber} • ${st.className || "B.Tech Computer Science"} • ${st.section || "Section A"} • Recognized by ITDA Paderu`;

  const dossierBtn = document.getElementById("topperOpenDossierBtn");
  if (dossierBtn) {
    if (canViewPrivate) {
      dossierBtn.classList.remove("hidden");
      dossierBtn.onclick = () => {
        closeTopperDetailsModal();
        openDossierModal(st.rollNumber);
      };
    } else {
      dossierBtn.classList.add("hidden");
      dossierBtn.onclick = null;
    }
  }

  // Subject-wise marks rows
  const subjectRowsHtml = subjects.map((sub, idx) => {
    const variance = sub.variance ?? (idx % 2 === 0 ? 3 : -2);
    const subAtt = Math.min(100, Math.max(45, stat.percentage + variance));
    const m = (marks[st.rollNumber] && marks[st.rollNumber][sub.code]) || { internal: 22, external: 54 };
    const maxMarks = Number(sub.maxMarks) || 100;
    const total = Math.min(maxMarks, (Number(m.internal) || 0) + (Number(m.external) || 0));
    const pct = Math.round((total / maxMarks) * 100);
    const grade = computeGradeFromPercent(pct);
    return `
      <tr>
        <td><b>${escapeHtml(sub.code)}</b></td>
        <td>${escapeHtml(sub.title)}<div class="student-table-sub">${escapeHtml(sub.faculty || "")}</div></td>
        <td style="text-align:center;">${Number(m.internal) || 0} + ${Number(m.external) || 0}</td>
        <td style="text-align:center;"><b>${total} / ${maxMarks}</b> (${pct}%)</td>
        <td style="text-align:center;"><span class="percent-chip ${subAtt >= 75 ? 'safe' : 'danger'}">${subAtt}%</span></td>
        <td style="text-align:center;"><span class="badge ${pct >= 40 ? 'badge-success' : 'badge-danger'}">${escapeHtml(grade)}</span></td>
      </tr>
    `;
  }).join("");

  // Recent 7-day attendance log
  const recentDates = Object.keys(attendance).sort().reverse().slice(0, 7);
  const recentHistoryHtml = recentDates.map(d => {
    const status = (attendance[d] && attendance[d][st.rollNumber]) || "unmarked";
    let badge = '<span class="badge badge-subtle">Not Marked</span>';
    if (status === "present") badge = '<span class="badge badge-success">Present</span>';
    else if (status === "absent") badge = '<span class="badge badge-danger">Absent</span>';
    else if (status === "late") badge = '<span class="badge badge-warning">Late</span>';
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; padding:7px 10px; background:var(--bg-subtle); border-radius:6px; margin-bottom:5px; font-size:12px;">
        <span>${formatDateDisplay(d)}</span>
        ${badge}
      </div>
    `;
  }).join("");

  const profileFieldsHtml = canViewPrivate
    ? `
      <div class="profile-fields-list">
        <div class="profile-field-item"><label>Full Name</label><span>${escapeHtml(st.name)}</span></div>
        <div class="profile-field-item"><label>Roll Number</label><span>#${escapeHtml(st.rollNumber)}</span></div>
        <div class="profile-field-item"><label>Course &amp; Section</label><span>${escapeHtml(st.className || 'B.Tech CSE')} • ${escapeHtml(st.section || 'Section A')}</span></div>
        <div class="profile-field-item"><label>Admission Date</label><span>${escapeHtml(st.joiningDate || '—')}</span></div>
        <div class="profile-field-item"><label>Email</label><span>${escapeHtml(st.email || '—')}</span></div>
        <div class="profile-field-item"><label>Student Phone</label><span>${escapeHtml(st.phone || '—')}</span></div>
        <div class="profile-field-item"><label>Father / Guardian (${escapeHtml(st.guardianRelation || 'Father')})</label><span>${escapeHtml(st.fatherName || '—')}</span></div>
        ${st.motherName ? `<div class="profile-field-item"><label>Mother's Name</label><span>${escapeHtml(st.motherName)}</span></div>` : ''}
        <div class="profile-field-item"><label>Parent Contact</label><div>${renderParentContactWidget(st, "topper")}</div></div>
        <div class="profile-field-item"><label>Village / Hometown</label><span>${escapeHtml(st.village || '—')}</span></div>
        <div class="profile-field-item"><label>Blood Group</label><span>${escapeHtml(st.bloodGroup || 'O+')}</span></div>
      </div>
    `
    : `
      <div class="profile-fields-list">
        <div class="profile-field-item"><label>Full Name</label><span>${escapeHtml(st.name)}</span></div>
        <div class="profile-field-item"><label>Roll Number</label><span>#${escapeHtml(st.rollNumber)}</span></div>
        <div class="profile-field-item"><label>Course &amp; Section</label><span>${escapeHtml(st.className || 'B.Tech CSE')} • ${escapeHtml(st.section || 'Section A')}</span></div>
        <div class="profile-field-item"><label>Admission Date</label><span>${escapeHtml(st.joiningDate || '—')}</span></div>
        <div class="profile-field-item"><label>ITDA Recognition</label><span>${escapeHtml(topperEntry.rankLabel)} — ${escapeHtml(topperEntry.note || 'Merit Award')}</span></div>
      </div>
      <div style="margin-top:10px; padding:10px 12px; border-radius:8px; background:var(--bg-subtle); border:1px dashed var(--border-light); font-size:12px; color:var(--text-muted);">
        🔒 Personal phone, family contact &amp; home address are restricted to Faculty, ITDA Admin, and the student's own family.
      </div>
    `;

  content.innerHTML = `
    <div class="topper-hero-card">
      <div style="display:flex; align-items:center; gap:14px;">
        <div class="topper-avatar" style="width:60px; height:60px; font-size:22px;">
          ${st.photo ? `<img src="${st.photo}" alt="${escapeHtml(st.name)}" class="student-avatar-img">` : escapeHtml(st.name.charAt(0))}
        </div>
        <div>
          <span class="topper-rank-pill">${escapeHtml(topperEntry.rankLabel)}</span>
          <h3 style="margin:2px 0; font-size:18px;">${escapeHtml(st.name)} <span class="text-sm text-muted">(#${escapeHtml(st.rollNumber)})</span></h3>
          <p class="text-sm" style="margin:0; color:#92400e;">${escapeHtml(topperEntry.note || "Academic Excellence")}</p>
        </div>
      </div>
      <div class="topper-hero-metrics">
        <div class="topper-hero-stat">
          <span>Marks Avg</span>
          <strong>${marksAvg}% (${escapeHtml(marksGrade)})</strong>
        </div>
        <div class="topper-hero-stat">
          <span>Attendance</span>
          <strong>${stat.percentage}%</strong>
        </div>
        <div class="topper-hero-stat">
          <span>Present Days</span>
          <strong>${stat.presentDays}/${stat.totalDays}</strong>
        </div>
      </div>
    </div>

    <div style="display:grid; grid-template-columns: 1.5fr 1fr; gap:18px; margin-bottom:18px;">
      <div>
        <div class="modal-section-title">Topper Profile &amp; Recognition Details</div>
        ${profileFieldsHtml}
      </div>
      <div>
        <div class="modal-section-title">Attendance Summary &amp; Recent Log</div>
        <div style="display:flex; flex-direction:column; gap:6px; font-size:12.5px; background:var(--bg-subtle); padding:12px; border-radius:10px; margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between;"><span>Total Academic Days:</span> <b>${stat.totalDays}</b></div>
          <div style="display:flex; justify-content:space-between;"><span>Present Days:</span> <b style="color:var(--success);">${stat.presentDays}</b></div>
          <div style="display:flex; justify-content:space-between;"><span>Late Marks:</span> <b style="color:var(--warning);">${stat.lateDays}</b></div>
          <div style="display:flex; justify-content:space-between;"><span>Absent Days:</span> <b style="color:var(--danger);">${stat.absentDays}</b></div>
          <div style="display:flex; justify-content:space-between;"><span>Standing:</span> <span class="badge ${stat.percentage >= 75 ? 'badge-success' : 'badge-danger'}">${stat.percentage >= 75 ? 'Exam Eligible' : 'Shortage'}</span></div>
        </div>
        <div style="max-height:175px; overflow-y:auto;">${recentHistoryHtml || '<p class="text-xs text-muted">No recent attendance records.</p>'}</div>
      </div>
    </div>

    <div class="modal-section-title">Subject-Wise Marks &amp; Academic Performance</div>
    <div class="table-responsive">
      <table class="data-table">
        <thead>
          <tr>
            <th>CODE</th>
            <th>SUBJECT &amp; FACULTY</th>
            <th style="text-align:center;">INT + EXT</th>
            <th style="text-align:center;">TOTAL / MAX</th>
            <th style="text-align:center;">ATTENDANCE</th>
            <th style="text-align:center;">GRADE</th>
          </tr>
        </thead>
        <tbody>
          ${subjectRowsHtml || '<tr><td colspan="6" class="text-muted" style="text-align:center;">No subjects configured.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;

  modal.showModal();
}

function closeTopperDetailsModal() {
  const modal = document.getElementById("topperDetailsModal");
  if (modal) modal.close();
}

function renderToppersManageTable() {
  const tbody = document.getElementById("toppersManageTbody");
  if (!tbody) return;
  tbody.innerHTML = "";

  if (toppers.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding:24px; color:var(--text-muted);">No toppers added yet.</td></tr>`;
    return;
  }

  toppers.forEach(t => {
    const st = students.find(s => String(s.rollNumber) === String(t.rollNumber));
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><span class="topper-rank-pill">${escapeHtml(t.rankLabel)}</span></td>
      <td><b>#${escapeHtml(t.rollNumber)}</b> — <a href="javascript:void(0)" onclick="openTopperDetailsModal('${escapeHtml(t.id)}', '${escapeHtml(t.rollNumber)}')" style="font-weight:700; color:var(--primary); text-decoration:none;">${escapeHtml(st?.name || "Student")}</a></td>
      <td>${escapeHtml(t.note)}</td>
      <td style="text-align:center;">
        <button type="button" class="btn btn-sm ${t.featured !== false ? 'btn-outline-success' : 'btn-outline'}" onclick="toggleTopperHighlight('${escapeHtml(t.id)}')">
          ${t.featured !== false ? '⭐ Highlighted' : 'Hidden'}
        </button>
      </td>
      <td style="text-align:center;">
        <button type="button" class="btn btn-sm btn-outline" onclick="openTopperDetailsModal('${escapeHtml(t.id)}', '${escapeHtml(t.rollNumber)}')" title="View Topper All Details">👁 View</button>
        <button type="button" class="btn btn-sm btn-ghost-danger" onclick="deleteTopper('${escapeHtml(t.id)}')">🗑</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function handleAddTopper(event) {
  event.preventDefault();
  if (!hasPermission("manage_toppers")) {
    showRbacDenied("Add Student to Toppers List", "ITDA District Admin Only");
    return;
  }
  const roll = document.getElementById("topperStudentSelect")?.value || "";
  const rankLabel = document.getElementById("topperRankInput")?.value.trim() || "⭐ Merit Topper";
  const note = document.getElementById("topperAchievementInput")?.value.trim() || "Academic Excellence";
  if (!roll) return;

  toppers.push({
    id: `TP-${Date.now()}`,
    rollNumber: roll,
    rankLabel,
    note,
    featured: true
  });
  saveToStorage();
  renderToppersManageTable();
  renderToppersSpotlight("teacherToppersGrid");
  renderToppersSpotlight("studentToppersGrid");
  renderToppersSpotlight("parentToppersGrid");
  document.getElementById("topperAchievementInput").value = "";
  toast(`Added Roll #${roll} to Highlighted Toppers List!`, "success");
}

function toggleTopperHighlight(topperId) {
  if (!hasPermission("manage_toppers")) {
    showRbacDenied("Modify Toppers Spotlight", "ITDA District Admin Only");
    return;
  }
  const target = toppers.find(t => t.id === topperId);
  if (!target) return;
  target.featured = target.featured === false;
  saveToStorage();
  renderToppersManageTable();
  renderToppersSpotlight("teacherToppersGrid");
  renderToppersSpotlight("studentToppersGrid");
  renderToppersSpotlight("parentToppersGrid");
}

function deleteTopper(topperId) {
  if (!hasPermission("manage_toppers")) {
    showRbacDenied("Remove Topper", "ITDA District Admin Only");
    return;
  }
  toppers = toppers.filter(t => t.id !== topperId);
  saveToStorage();
  renderToppersManageTable();
  renderToppersSpotlight("teacherToppersGrid");
  renderToppersSpotlight("studentToppersGrid");
  renderToppersSpotlight("parentToppersGrid");
  toast("Removed entry from Toppers List.", "info");
}

function autoPickTopScorers() {
  if (!hasPermission("manage_toppers")) {
    showRbacDenied("Auto-Highlight Top Scorers", "ITDA District Admin Only");
    return;
  }
  const ranked = [...students]
    .map(s => ({
      student: s,
      marksPct: getStudentMarksAverage(s.rollNumber),
      attPct: getStudentAttendanceStats(s.rollNumber).percentage
    }))
    .sort((a, b) => b.marksPct - a.marksPct)
    .slice(0, 3);

  const medals = ["🥇 1st Rank", "🥈 2nd Rank", "🥉 3rd Rank"];
  toppers = ranked.map((r, i) => ({
    id: `TP-AUTO-${i + 1}`,
    rollNumber: r.student.rollNumber,
    rankLabel: medals[i] || `Rank #${i + 1}`,
    note: `${r.marksPct}% Marks • ${r.attPct}% Attendance`,
    featured: true
  }));

  saveToStorage();
  renderToppersManageTable();
  renderToppersSpotlight("teacherToppersGrid");
  renderToppersSpotlight("studentToppersGrid");
  renderToppersSpotlight("parentToppersGrid");
  toast("Auto-highlighted top 3 scorers from Marks & Attendance!", "success");
}

// ========================================================
// ITDA ADMIN DIRECTORY CRUD & MEDIA UPDATES ENGINE (2026)
// ========================================================
function seedDefaultDirUpdates() {
  dirUpdates = [
    {
      id: "UPD-1",
      format: "image",
      title: "ITDA Paderu Tribal Welfare & Academic Monitoring Hub (2026)",
      mandal: "All 11 Agency Mandals",
      description: "Daily biometric attendance, hostel nutrition, and scholarship verification across 39 Grama Sachivalayams and 236 mapped agency villages.",
      mediaUrl: "itda_logo.jpg",
      linkUrl: "",
      linkLabel: "",
      postedAt: "2026-12-01"
    },
    {
      id: "UPD-2",
      format: "link",
      title: "AP Tribal Welfare & ASR District Official Governance Portal",
      mandal: "Paderu",
      description: "Access official circulars, Jagananna Vidya Deevena & Vasathi Deevena guidelines, and RoFR agency administration portals.",
      mediaUrl: "",
      linkUrl: "https://aptribes.ap.gov.in/",
      linkLabel: "Visit AP Tribal Welfare Portal →",
      postedAt: "2026-12-03"
    }
  ];
}

function sanitizeExternalUrl(url, allowDataImage = false, allowDataVideo = false) {
  const raw = String(url || "").trim();
  if (!raw) return "";
  if (allowDataImage && raw.startsWith("data:image/")) return raw;
  if (allowDataVideo && raw.startsWith("data:video/")) return raw;
  if (/^(itda_emblem\.png|itda_logo\.jpg)$/i.test(raw)) return raw;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
  } catch {
    return "";
  }
  return "";
}

function extractYouTubeEmbedUrl(url) {
  const safe = sanitizeExternalUrl(url);
  if (!safe) return "";
  const m = safe.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}` : "";
}

function renderDirectoryUpdatesGrid(container, list, isAdmin) {
  container.innerHTML = "";
  if (!list || list.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 48px; background: var(--bg-surface); border-radius: 16px; border: 1px solid var(--border-light);">
        <p style="font-size: 16px; font-weight: 700; color: var(--text-main); margin-bottom: 6px;">No official updates found</p>
        <p style="font-size: 13px; color: var(--text-muted);">ITDA Admin can publish updates in Video, Image, Link, or Circular format.</p>
      </div>
    `;
    return;
  }

  const formatLabels = {
    video: "🎬 Video Update",
    image: "🖼️ Image Update",
    link: "🔗 Official Link",
    notice: "📢 Circular / Notice"
  };

  list.forEach(u => {
    const card = document.createElement("div");
    card.className = "dir-update-card";

    let mediaHtml = "";
    if (u.format === "video") {
      const ytEmbed = extractYouTubeEmbedUrl(u.mediaUrl || u.linkUrl);
      const safeVid = sanitizeExternalUrl(u.mediaUrl || u.linkUrl, false, true);
      if (ytEmbed) {
        mediaHtml = `<div class="dir-update-media"><iframe src="${escapeHtml(ytEmbed)}" allowfullscreen title="${escapeHtml(u.title)}"></iframe></div>`;
      } else if (safeVid) {
        mediaHtml = `<div class="dir-update-media"><video src="${escapeHtml(safeVid)}" controls preload="metadata"></video></div>`;
      }
    } else if (u.format === "image") {
      const safeImg = sanitizeExternalUrl(u.mediaUrl || u.linkUrl, true, false);
      if (safeImg) {
        mediaHtml = `<div class="dir-update-media"><img src="${escapeHtml(safeImg)}" alt="${escapeHtml(u.title)}"></div>`;
      }
    }

    const safeLink = sanitizeExternalUrl(u.linkUrl || (u.format === "link" ? u.mediaUrl : ""));
    const safeId = escapeHtml(u.id);

    card.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
        <span class="badge badge-purple">${formatLabels[u.format] || "📢 Update"}</span>
        <span class="badge badge-subtle">📍 ${escapeHtml(u.mandal || "All 11 Agency Mandals")} • ${escapeHtml(u.postedAt || "")}</span>
      </div>
      <h3 style="font-size:15.5px; font-weight:800; color:var(--text-main); margin:0;">${escapeHtml(u.title)}</h3>
      ${mediaHtml}
      <p style="font-size:13px; color:var(--text-body); line-height:1.5; margin:0;">${escapeHtml(u.description)}</p>
      ${safeLink ? `
        <div>
          <a href="${escapeHtml(safeLink)}" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-success">
            ${escapeHtml(u.linkLabel || "Open Official Link →")}
          </a>
        </div>
      ` : ''}
      ${isAdmin ? `
        <div class="officer-admin-actions">
          <button type="button" class="btn btn-sm btn-outline" onclick="openDirUpdateModal('${safeId}')">✏️ Edit Update</button>
          <button type="button" class="btn btn-sm btn-ghost-danger" onclick="deleteDirUpdate('${safeId}')">🗑 Delete</button>
        </div>
      ` : ''}
    `;
    container.appendChild(card);
  });
}

// ---------- OFFICER CRUD (ITDA ADMIN ONLY) ----------
function openOfficerModal(officerId = null) {
  if (!hasPermission("manage_officers")) {
    showRbacDenied("Add / Edit ASR Directory Officers", "ITDA District Admin Only");
    return;
  }
  const modal = document.getElementById("officerEditorModal");
  const form = document.getElementById("officerEditorForm");
  if (!modal || !form) return;
  form.reset();
  officerDraftPhoto = "";

  const statusEl = document.getElementById("officerPhotoStatus");
  if (officerId) {
    const off = asrOfficers.find(o => String(o.id) === String(officerId));
    if (!off) return;
    document.getElementById("officerEditId").value = off.id;
    document.getElementById("officerModalTitle").textContent = `Edit Officer: ${off.name}`;
    document.getElementById("officerSaveBtn").textContent = "Save Officer Changes";
    document.getElementById("officerNameInput").value = off.name || "";
    document.getElementById("officerDesigInput").value = off.designation || "";
    document.getElementById("officerLevelSelect").value = off.level || "ITDA";
    document.getElementById("officerMandalSelect").value = off.mandal || "Paderu";
    document.getElementById("officerDeptInput").value = off.department || "";
    document.getElementById("officerJurisdictionInput").value = off.jurisdiction || "";
    document.getElementById("officerOfficeInput").value = off.officeLocation || "";
    document.getElementById("officerMobileInput").value = off.mobile || off.phone || "";
    document.getElementById("officerPhoneInput").value = off.phone || "";
    document.getElementById("officerEmailInput").value = off.email || "";
    document.getElementById("officerWorkInput").value = off.workIn2026 || "";
    officerDraftPhoto = off.photo || "";
    if (statusEl) statusEl.textContent = officerDraftPhoto ? "Existing photo attached" : "No photo selected";
  } else {
    document.getElementById("officerEditId").value = "";
    document.getElementById("officerModalTitle").textContent = "Add New ASR / ITDA Officer";
    document.getElementById("officerSaveBtn").textContent = "Save Officer";
    if (statusEl) statusEl.textContent = "No photo selected";
  }
  modal.showModal();
}

function closeOfficerModal() {
  document.getElementById("officerEditorModal")?.close();
}

function handleOfficerPhotoUpload(input) {
  const file = input?.files?.[0];
  if (!file || !file.type.startsWith("image/")) {
    toast("Please select a valid image file.", "danger");
    return;
  }
  compressImageFileToDataUrl(file, 320, 0.8)
    .then(dataUrl => {
      officerDraftPhoto = dataUrl;
      const statusEl = document.getElementById("officerPhotoStatus");
      if (statusEl) statusEl.textContent = `Photo attached (${file.name})`;
    })
    .catch(() => toast("Could not load officer photo.", "danger"));
}

function clearOfficerDraftPhoto() {
  officerDraftPhoto = "";
  const inp = document.getElementById("officerPhotoFileInput");
  if (inp) inp.value = "";
  const statusEl = document.getElementById("officerPhotoStatus");
  if (statusEl) statusEl.textContent = "No photo selected";
}

function handleSaveOfficer(event) {
  event.preventDefault();
  if (!hasPermission("manage_officers")) {
    showRbacDenied("Save ASR Officer", "ITDA District Admin Only");
    return;
  }

  const editId = document.getElementById("officerEditId").value.trim();
  const payload = {
    id: editId || `OFF-CUSTOM-${Date.now()}`,
    name: document.getElementById("officerNameInput").value.trim(),
    designation: document.getElementById("officerDesigInput").value.trim(),
    level: document.getElementById("officerLevelSelect").value,
    mandal: document.getElementById("officerMandalSelect").value,
    department: document.getElementById("officerDeptInput").value.trim(),
    jurisdiction: document.getElementById("officerJurisdictionInput").value.trim(),
    officeLocation: document.getElementById("officerOfficeInput").value.trim(),
    mobile: document.getElementById("officerMobileInput").value.trim(),
    phone: document.getElementById("officerPhoneInput").value.trim() || document.getElementById("officerMobileInput").value.trim(),
    email: document.getElementById("officerEmailInput").value.trim(),
    workIn2026: document.getElementById("officerWorkInput").value.trim(),
    photo: officerDraftPhoto || ""
  };

  if (editId) {
    const idx = asrOfficers.findIndex(o => String(o.id) === String(editId));
    if (idx !== -1) asrOfficers[idx] = { ...asrOfficers[idx], ...payload };
    toast(`Updated officer: ${payload.name}`, "success");
  } else {
    asrOfficers.unshift(payload);
    toast(`Added new officer: ${payload.name}`, "success");
  }

  saveToStorage();
  closeOfficerModal();
  switchDirectoryView("officers");
}

function deleteOfficer(officerId) {
  if (!hasPermission("manage_officers")) {
    showRbacDenied("Remove ASR Officer", "ITDA District Admin Only");
    return;
  }
  const off = asrOfficers.find(o => String(o.id) === String(officerId));
  if (!off) return;
  if (!confirm(`Remove officer "${off.name}" from the directory?`)) return;
  asrOfficers = asrOfficers.filter(o => String(o.id) !== String(officerId));
  saveToStorage();
  renderAsrDirectory();
  toast(`Removed officer ${off.name}.`, "info");
}

// ---------- SACHIVALAYAM & VILLAGES CRUD (ITDA ADMIN ONLY) ----------
function openSachivalayamModal(code = null) {
  if (!hasPermission("manage_officers")) {
    showRbacDenied("Manage Grama Sachivalayams & Villages", "ITDA District Admin Only");
    return;
  }
  const modal = document.getElementById("sachivalayamEditorModal");
  const form = document.getElementById("sachivalayamEditorForm");
  if (!modal || !form) return;
  form.reset();

  if (code) {
    const s = asrSachivalayams.find(item => String(item.code) === String(code));
    if (!s) return;
    document.getElementById("sachiEditCode").value = s.code;
    document.getElementById("sachiModalTitle").textContent = `Edit Secretariat: ${s.name}`;
    document.getElementById("sachiSaveBtn").textContent = "Save Changes";
    document.getElementById("sachiCodeInput").value = s.code;
    document.getElementById("sachiNameInput").value = s.name;
    document.getElementById("sachiMandalSelect").value = s.mandal || "Paderu";
    document.getElementById("sachiHqInput").value = s.headquarter || "";
    document.getElementById("sachiPopInput").value = s.population || "";
    document.getElementById("sachiHouseholdsInput").value = s.households || "";
    document.getElementById("sachiVillagesInput").value = (s.mappedVillages || []).join(", ");
    document.getElementById("sachiWedName").value = s.wed?.name || "";
    document.getElementById("sachiWedPhone").value = s.wed?.phone || "";
    document.getElementById("sachiPsName").value = s.ps?.name || "";
    document.getElementById("sachiPsPhone").value = s.ps?.phone || "";
    document.getElementById("sachiVroName").value = s.vro?.name || "";
    document.getElementById("sachiVroPhone").value = s.vro?.phone || "";
  } else {
    document.getElementById("sachiEditCode").value = "";
    document.getElementById("sachiModalTitle").textContent = "Add Grama Sachivalayam & Mapped Villages";
    document.getElementById("sachiSaveBtn").textContent = "Save Sachivalayam & Villages";
  }
  modal.showModal();
}

function closeSachivalayamModal() {
  document.getElementById("sachivalayamEditorModal")?.close();
}

function handleSaveSachivalayam(event) {
  event.preventDefault();
  if (!hasPermission("manage_officers")) {
    showRbacDenied("Save Grama Sachivalayam & Villages", "ITDA District Admin Only");
    return;
  }

  const editCode = document.getElementById("sachiEditCode").value.trim();
  const code = document.getElementById("sachiCodeInput").value.trim().toUpperCase();
  const hq = document.getElementById("sachiHqInput").value.trim();
  const villagesRaw = document.getElementById("sachiVillagesInput").value;
  let mappedVillages = villagesRaw.split(/[\n,]+/).map(v => v.trim()).filter(Boolean);
  if (mappedVillages.length === 0 && hq) mappedVillages = [hq];

  const existing = editCode ? asrSachivalayams.find(x => x.code === editCode) : null;
  if (!editCode && asrSachivalayams.some(x => x.code.toLowerCase() === code.toLowerCase())) {
    toast(`Secretariat code "${code}" already exists!`, "danger");
    return;
  }

  const payload = {
    ...(existing || {}),
    code,
    name: document.getElementById("sachiNameInput").value.trim(),
    mandal: document.getElementById("sachiMandalSelect").value,
    headquarter: hq,
    population: document.getElementById("sachiPopInput").value.trim() || "2,500",
    households: document.getElementById("sachiHouseholdsInput").value.trim() || "600",
    mappedVillages,
    wed: { ...(existing?.wed || { role: "Biometric attendance & scholarships" }), name: document.getElementById("sachiWedName").value.trim() || "W&ED Assistant", phone: document.getElementById("sachiWedPhone").value.trim() || "N/A" },
    ps: { ...(existing?.ps || { role: "Gram Panchayat services & sanitation" }), name: document.getElementById("sachiPsName").value.trim() || "Panchayat Secretary", phone: document.getElementById("sachiPsPhone").value.trim() || "N/A" },
    vro: { ...(existing?.vro || { role: "1/70 Act, RoFR titles & certificates" }), name: document.getElementById("sachiVroName").value.trim() || "VRO", phone: document.getElementById("sachiVroPhone").value.trim() || "N/A" },
    anm: existing?.anm || { name: "Village Health ANM", phone: "N/A", role: "Hostel health & immunization" },
    mahilaPolice: existing?.mahilaPolice || { name: "Mahila Police", phone: "N/A", role: "Student safety & Disha support" }
  };

  if (editCode) {
    const idx = asrSachivalayams.findIndex(x => x.code === editCode);
    if (idx !== -1) asrSachivalayams[idx] = payload;
    toast(`Updated Sachivalayam: ${payload.name}`, "success");
  } else {
    asrSachivalayams.unshift(payload);
    toast(`Added Sachivalayam & ${mappedVillages.length} villages!`, "success");
  }

  saveToStorage();
  closeSachivalayamModal();
  switchDirectoryView("sachivalayam");
}

function quickAddVillageToSachivalayam(code) {
  if (!hasPermission("manage_officers")) {
    showRbacDenied("Add New Village", "ITDA District Admin Only");
    return;
  }
  const s = asrSachivalayams.find(x => String(x.code) === String(code));
  if (!s) return;
  const newVillage = prompt(`Add a new village / hamlet under ${s.name}:`);
  if (!newVillage || !newVillage.trim()) return;
  const trimmed = newVillage.trim();
  if (!s.mappedVillages.includes(trimmed)) {
    s.mappedVillages.push(trimmed);
    saveToStorage();
    renderAsrDirectory();
    toast(`Added village "${trimmed}" to ${s.name}!`, "success");
  }
}

function removeVillageFromSachivalayam(code, villageName) {
  if (!hasPermission("manage_officers")) {
    showRbacDenied("Remove Village", "ITDA District Admin Only");
    return;
  }
  const s = asrSachivalayams.find(x => String(x.code) === String(code));
  if (!s) return;
  if ((s.mappedVillages || []).length <= 1) {
    toast("A Sachivalayam must have at least 1 mapped village.", "warning");
    return;
  }
  s.mappedVillages = s.mappedVillages.filter(v => v !== villageName);
  saveToStorage();
  renderAsrDirectory();
  toast(`Removed village "${villageName}".`, "info");
}

function deleteSachivalayam(code) {
  if (!hasPermission("manage_officers")) {
    showRbacDenied("Delete Grama Sachivalayam", "ITDA District Admin Only");
    return;
  }
  const s = asrSachivalayams.find(x => String(x.code) === String(code));
  if (!s) return;
  if (!confirm(`Delete "${s.name}" and its mapped villages?`)) return;
  asrSachivalayams = asrSachivalayams.filter(x => String(x.code) !== String(code));
  saveToStorage();
  renderAsrDirectory();
  toast(`Deleted ${s.name}.`, "info");
}

// ---------- OFFICIAL MEDIA UPDATES CRUD (VIDEO / IMAGE / LINK / NOTICE) ----------
function openDirUpdateModal(updateId = null) {
  if (!hasPermission("manage_officers")) {
    showRbacDenied("Publish Directory Updates", "ITDA District Admin Only");
    return;
  }
  const modal = document.getElementById("dirUpdateModal");
  const form = document.getElementById("dirUpdateForm");
  if (!modal || !form) return;
  form.reset();
  dirUpdateDraftMedia = "";

  const fileStatus = document.getElementById("dirUpdateFileStatus");
  if (updateId) {
    const u = dirUpdates.find(item => String(item.id) === String(updateId));
    if (!u) return;
    document.getElementById("dirUpdateEditId").value = u.id;
    document.getElementById("dirUpdateModalTitle").textContent = "Edit Directory Update";
    document.getElementById("dirUpdateSaveBtn").textContent = "Save Update";
    document.getElementById("dirUpdateFormatSelect").value = u.format || "image";
    document.getElementById("dirUpdateMandalSelect").value = u.mandal || "All 11 Agency Mandals";
    document.getElementById("dirUpdateTitleInput").value = u.title || "";
    document.getElementById("dirUpdateDescInput").value = u.description || "";
    document.getElementById("dirUpdateLinkLabelInput").value = u.linkLabel || "";
    if (String(u.mediaUrl || "").startsWith("data:")) {
      dirUpdateDraftMedia = u.mediaUrl;
      document.getElementById("dirUpdateUrlInput").value = u.linkUrl || "";
      if (fileStatus) fileStatus.textContent = "Uploaded media attached";
    } else {
      document.getElementById("dirUpdateUrlInput").value = u.mediaUrl || u.linkUrl || "";
      if (fileStatus) fileStatus.textContent = "No file uploaded";
    }
  } else {
    document.getElementById("dirUpdateEditId").value = "";
    document.getElementById("dirUpdateModalTitle").textContent = "Post Official ITDA Directory Update";
    document.getElementById("dirUpdateSaveBtn").textContent = "Publish Update";
    if (fileStatus) fileStatus.textContent = "No file uploaded";
  }

  toggleDirUpdateFormatFields();
  modal.showModal();
}

function closeDirUpdateModal() {
  document.getElementById("dirUpdateModal")?.close();
}

function toggleDirUpdateFormatFields() {
  const fmt = document.getElementById("dirUpdateFormatSelect")?.value || "image";
  const urlGroup = document.getElementById("dirUpdateUrlGroup");
  const fileGroup = document.getElementById("dirUpdateFileGroup");
  const linkLabelGroup = document.getElementById("dirUpdateLinkLabelGroup");
  const urlLabel = document.getElementById("dirUpdateUrlLabel");
  const fileInput = document.getElementById("dirUpdateFileInput");

  if (fmt === "video") {
    urlGroup?.classList.remove("hidden");
    fileGroup?.classList.remove("hidden");
    linkLabelGroup?.classList.add("hidden");
    if (urlLabel) urlLabel.textContent = "Video URL (YouTube link or MP4 URL)";
    if (fileInput) fileInput.setAttribute("accept", "video/*");
  } else if (fmt === "image") {
    urlGroup?.classList.remove("hidden");
    fileGroup?.classList.remove("hidden");
    linkLabelGroup?.classList.add("hidden");
    if (urlLabel) urlLabel.textContent = "Image URL (or upload image below)";
    if (fileInput) fileInput.setAttribute("accept", "image/*");
  } else if (fmt === "link") {
    urlGroup?.classList.remove("hidden");
    fileGroup?.classList.add("hidden");
    linkLabelGroup?.classList.remove("hidden");
    if (urlLabel) urlLabel.textContent = "Official Link URL *";
  } else {
    urlGroup?.classList.add("hidden");
    fileGroup?.classList.add("hidden");
    linkLabelGroup?.classList.add("hidden");
  }
}

function handleDirUpdateFileUpload(input) {
  const file = input?.files?.[0];
  if (!file) return;
  const fmt = document.getElementById("dirUpdateFormatSelect")?.value || "image";
  const statusEl = document.getElementById("dirUpdateFileStatus");

  if (fmt === "video" || file.type.startsWith("video/")) {
    if (!file.type.startsWith("video/")) {
      toast("Please choose a valid video file (MP4 / WebM).", "danger");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast("Video file exceeds 3 MB browser storage limit; paste a YouTube/MP4 URL instead.", "warning");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      dirUpdateDraftMedia = String(reader.result || "");
      if (statusEl) statusEl.textContent = `Video attached: ${file.name}`;
    };
    reader.readAsDataURL(file);
    return;
  }

  if (!file.type.startsWith("image/")) {
    toast("Please select a valid image or video file.", "danger");
    return;
  }
  compressImageFileToDataUrl(file, 960, 0.82)
    .then(dataUrl => {
      dirUpdateDraftMedia = dataUrl;
      if (statusEl) statusEl.textContent = `Image attached: ${file.name}`;
    })
    .catch(() => toast("Could not load selected image.", "danger"));
}

function clearDirUpdateDraftMedia() {
  dirUpdateDraftMedia = "";
  const inp = document.getElementById("dirUpdateFileInput");
  if (inp) inp.value = "";
  const statusEl = document.getElementById("dirUpdateFileStatus");
  if (statusEl) statusEl.textContent = "No file uploaded";
}

function handleSaveDirUpdate(event) {
  event.preventDefault();
  if (!hasPermission("manage_officers")) {
    showRbacDenied("Publish Directory Update", "ITDA District Admin Only");
    return;
  }

  const editId = document.getElementById("dirUpdateEditId").value.trim();
  const format = document.getElementById("dirUpdateFormatSelect").value;
  const urlInputVal = document.getElementById("dirUpdateUrlInput").value.trim();
  const mediaUrl = dirUpdateDraftMedia || (format !== "link" ? sanitizeExternalUrl(urlInputVal, true, true) : "");
  const linkUrl = format === "link" ? sanitizeExternalUrl(urlInputVal) : "";

  if (format === "link" && !linkUrl) {
    toast("Please provide a valid http:// or https:// URL for the Link update.", "danger");
    return;
  }

  const payload = {
    id: editId || `UPD-${Date.now()}`,
    format,
    mandal: document.getElementById("dirUpdateMandalSelect").value,
    title: document.getElementById("dirUpdateTitleInput").value.trim(),
    description: document.getElementById("dirUpdateDescInput").value.trim(),
    mediaUrl,
    linkUrl,
    linkLabel: document.getElementById("dirUpdateLinkLabelInput").value.trim(),
    postedAt: todayDateString()
  };

  if (editId) {
    const idx = dirUpdates.findIndex(u => String(u.id) === String(editId));
    if (idx !== -1) dirUpdates[idx] = payload;
    toast("Updated directory announcement!", "success");
  } else {
    dirUpdates.unshift(payload);
    toast(`Published ${format.toUpperCase()} update to ASR Directory!`, "success");
  }

  saveToStorage();
  closeDirUpdateModal();
  switchDirectoryView("updates");
}

function deleteDirUpdate(updateId) {
  if (!hasPermission("manage_officers")) {
    showRbacDenied("Delete Directory Update", "ITDA District Admin Only");
    return;
  }
  dirUpdates = dirUpdates.filter(u => String(u.id) !== String(updateId));
  saveToStorage();
  renderAsrDirectory();
  toast("Deleted directory update.", "info");
}

function resetDirectoryDataToDefaults() {
  if (!hasPermission("manage_officers")) {
    showRbacDenied("Reset Directory Dataset", "ITDA District Admin Only");
    return;
  }
  if (!confirm("Restore default 2026 ASR Officers, Grama Sachivalayams & Updates?")) return;
  localStorage.removeItem(STORAGE_OFFICERS);
  localStorage.removeItem(STORAGE_SACHIVALAYAMS);
  localStorage.removeItem(STORAGE_DIR_UPDATES);
  asrOfficers = [];
  asrSachivalayams = [];
  dirUpdates = [];
  initApp().then(() => {
    switchDirectoryView(currentDirectoryView);
    toast("Restored original 2026 Directory dataset.", "info");
  });
}

// ========================================================
// PARENT ROLE PORTAL & PARENT-FACULTY-ITDA CONVERSATIONS
// ========================================================
function seedDefaultParentConversations() {
  const s1 = students[0];
  if (!s1) return;
  parentConversations = [
    {
      id: "CONV-101",
      rollNumber: s1.rollNumber,
      studentName: s1.name,
      parentName: s1.fatherName || "Mr. Ch. Narayana",
      topic: "School Performance & Marks Review",
      updatedAt: "2026-12-05",
      messages: [
        {
          id: "MSG-1",
          senderRole: "parent",
          senderName: s1.fatherName || "Mr. Ch. Narayana",
          topic: "School Performance & Marks Review",
          text: "Respected Faculty, I am observing my son's attendance and Data Structures marks. Please let us know if he needs extra lab practice.",
          snapshot: "Attendance: 89% • Marks Avg: 81%",
          sentAt: "05 Dec 2026"
        },
        {
          id: "MSG-2",
          senderRole: "teacher",
          senderName: "Prof. R. V. Sharma",
          topic: "Reply",
          text: "Your son is doing well in class and attending lab sessions regularly. Keep encouraging consistent attendance above 85%.",
          snapshot: "",
          sentAt: "05 Dec 2026"
        }
      ]
    }
  ];
}

function updateParentMessagesBadge() {
  const badge = document.getElementById("parentMsgCounter");
  if (!badge) return;
  const totalConvs = parentConversations.length;
  badge.textContent = totalConvs;
  badge.style.display = totalConvs > 0 ? "inline-block" : "none";
}

function renderParentDashboard() {
  if (!currentUser || currentUser.role !== "parent") return;
  const roll = currentUser.rollNumber;
  const s = students.find(item => String(item.rollNumber) === String(roll)) || currentUser.studentData;
  if (!s) return;

  const stat = getStudentAttendanceStats(roll);
  const marksAvg = getStudentMarksAverage(roll);
  const marksGrade = computeGradeFromPercent(marksAvg);

  const avatar = document.getElementById("parentChildAvatar");
  if (avatar) {
    if (s.photo) {
      avatar.innerHTML = `<img src="${s.photo}" alt="${escapeHtml(s.name)}" class="student-avatar-img">`;
    } else {
      avatar.textContent = s.name.charAt(0);
    }
  }
  const guardLabel = document.getElementById("parentGuardianBannerLabel");
  if (guardLabel) guardLabel.textContent = `PARENT PORTAL • GUARDIAN: ${s.fatherName || currentUser.displayName}`;

  document.getElementById("parentChildName").textContent = s.name;
  document.getElementById("parentChildRoll").textContent = s.rollNumber;
  document.getElementById("parentChildClass").textContent = s.className || "B.Tech Computer Science";
  document.getElementById("parentChildSection").textContent = s.section || "Section A";
  document.getElementById("parentChildVillage").textContent = s.village || "ASR Agency";

  const statusBadge = document.getElementById("parentChildStatusBadge");
  const statusText = document.getElementById("parentChildAttText");
  if (statusBadge && statusText) {
    if (stat.percentage >= 75) {
      statusBadge.style.borderColor = "var(--success)";
      statusText.textContent = "Safe Standing (≥ 75%)";
      statusText.style.color = "#ffffff";
    } else {
      statusBadge.style.borderColor = "var(--danger)";
      statusText.textContent = "Attendance Shortage (< 75%)";
      statusText.style.color = "#fca5a5";
    }
  }

  document.getElementById("parentKpiAttPct").textContent = `${stat.percentage}%`;
  document.getElementById("parentKpiAttDays").textContent = `${stat.presentDays} / ${stat.totalDays} days`;
  document.getElementById("parentKpiMarksPct").textContent = `${marksAvg}%`;
  document.getElementById("parentKpiMarksGrade").textContent = `Overall Grade: ${marksGrade}`;
  document.getElementById("parentKpiPresent").textContent = stat.presentDays;
  document.getElementById("parentKpiLate").textContent = `${stat.lateDays} late marks`;
  document.getElementById("parentKpiAbsent").textContent = stat.absentDays;
  const approvedLeaves = leaves.filter(l => String(l.rollNumber) === String(roll) && l.status === "Approved");
  document.getElementById("parentKpiLeaves").textContent = `${approvedLeaves.length} approved leaves`;

  // Child Subject-Wise Performance Table
  const tbody = document.getElementById("parentSubjectsTbody");
  if (tbody) {
    tbody.innerHTML = "";
    subjects.forEach((sub, idx) => {
      const variance = sub.variance ?? (idx % 2 === 0 ? 3 : -2);
      const subAtt = Math.min(100, Math.max(45, stat.percentage + variance));
      const m = (marks[roll] && marks[roll][sub.code]) || { internal: 22, external: 54 };
      const maxMarks = Number(sub.maxMarks) || 100;
      const total = Math.min(maxMarks, (Number(m.internal) || 0) + (Number(m.external) || 0));
      const pct = Math.round((total / maxMarks) * 100);
      const grade = computeGradeFromPercent(pct);

      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td><b>${escapeHtml(sub.code)}</b></td>
        <td>${escapeHtml(sub.title)}</td>
        <td>${escapeHtml(sub.faculty)}</td>
        <td style="text-align:center;"><span class="percent-chip ${subAtt >= 75 ? 'safe' : 'danger'}">${subAtt}%</span></td>
        <td style="text-align:center;">${Number(m.internal) || 0} + ${Number(m.external) || 0}</td>
        <td style="text-align:center;"><b>${total} / ${maxMarks}</b></td>
        <td style="text-align:center;"><span class="badge ${pct >= 40 ? 'badge-success' : 'badge-danger'}">${grade}</span></td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Recent 10-Day Timeline
  const timeline = document.getElementById("parentRecentTimeline");
  if (timeline) {
    timeline.innerHTML = "";
    const dates = Object.keys(attendance).sort().reverse().slice(0, 10);
    dates.forEach(d => {
      const mark = attendance[d][roll] || "unmarked";
      let badge = `<span class="badge badge-subtle">Unmarked</span>`;
      if (mark === "present") badge = `<span class="badge badge-success">✓ Present</span>`;
      else if (mark === "absent") badge = `<span class="badge badge-danger">✕ Absent</span>`;
      else if (mark === "late") badge = `<span class="badge badge-warning">⏱ Late</span>`;

      const item = document.createElement("div");
      item.className = "timeline-item";
      item.innerHTML = `<span class="timeline-date">${formatDateDisplay(d)}</span><div>${badge}</div>`;
      timeline.appendChild(item);
    });
  }

  // Child Leave History
  const leavesList = document.getElementById("parentChildLeavesList");
  if (leavesList) {
    leavesList.innerHTML = "";
    const myLeaves = leaves.filter(l => String(l.rollNumber) === String(roll));
    if (myLeaves.length === 0) {
      leavesList.innerHTML = `<p class="text-muted text-sm" style="padding: 12px;">No leave applications submitted by your child.</p>`;
    } else {
      myLeaves.forEach(l => {
        let badge = `<span class="badge badge-warning">Pending</span>`;
        if (l.status === "Approved") badge = `<span class="badge badge-success">✓ Approved</span>`;
        else if (l.status === "Rejected") badge = `<span class="badge badge-danger">✕ Rejected</span>`;
        const card = document.createElement("div");
        card.className = "leave-request-card";
        card.innerHTML = `
          <div class="leave-request-head">
            <span class="badge badge-subtle">${escapeHtml(l.leaveType)}</span>
            ${badge}
          </div>
          <p style="font-size:12.5px; font-weight:700; margin-bottom:4px;">${formatDateDisplay(l.fromDate)} → ${formatDateDisplay(l.toDate)}</p>
          <p style="font-size:12px; color:var(--text-muted); margin-bottom:6px;">${escapeHtml(l.reason)}</p>
          <button type="button" class="btn btn-sm btn-outline" onclick="openLeaveLetterModal('${escapeHtml(l.id)}')">📄 Read Letter</button>
        `;
        leavesList.appendChild(card);
      });
    }
  }

  renderToppersSpotlight("parentToppersGrid");
}

function renderParentMessagesPage() {
  if (!currentUser || currentUser.role !== "parent") return;
  const roll = currentUser.rollNumber;
  const threadEl = document.getElementById("parentChatThread");
  const subEl = document.getElementById("parentChatHeaderSub");
  const countBadge = document.getElementById("parentChatCountBadge");
  if (!threadEl) return;

  const conv = parentConversations.find(c => String(c.rollNumber) === String(roll));
  const messages = conv ? conv.messages : [];
  if (subEl) subEl.textContent = `Child: ${currentUser.childName || "Student"} (Roll #${roll})`;
  if (countBadge) countBadge.textContent = `${messages.length} messages`;

  threadEl.innerHTML = "";
  if (messages.length === 0) {
    threadEl.innerHTML = `<p class="text-muted text-sm" style="text-align:center; padding: 24px;">No messages yet. Send your child's school performance note to Faculty on the left.</p>`;
    return;
  }

  messages.forEach(m => {
    const roleLabel = m.senderRole === "admin" ? "🏛️ ITDA Admin" : (m.senderRole === "teacher" ? "👨‍🏫 Faculty" : "👪 Parent");
    const bubble = document.createElement("div");
    bubble.className = `chat-bubble ${m.senderRole}`;
    bubble.innerHTML = `
      <div class="chat-bubble-head">
        <span>${roleLabel} • ${escapeHtml(m.senderName)}</span>
        <span>${escapeHtml(m.sentAt)}</span>
      </div>
      ${m.topic && m.topic !== "Reply" ? `<div class="text-xs" style="font-weight:700; color:var(--primary); margin-bottom:3px;">Topic: ${escapeHtml(m.topic)}</div>` : ''}
      <div>${escapeHtml(m.text)}</div>
      ${m.snapshot ? `<div class="chat-snapshot-pill">📊 ${escapeHtml(m.snapshot)}</div>` : ''}
    `;
    threadEl.appendChild(bubble);
  });
}

function handleParentSendMessage(event) {
  event.preventDefault();
  if (!hasPermission("message_faculty") || currentUser?.role !== "parent") {
    showRbacDenied("Send Parent Performance Message to Faculty", "Authenticated Parent");
    return;
  }

  const roll = currentUser.rollNumber;
  const s = students.find(item => String(item.rollNumber) === String(roll)) || currentUser.studentData;
  const topic = document.getElementById("parentMsgTopicSelect")?.value || "School Performance";
  const text = document.getElementById("parentMsgTextInput")?.value.trim() || "";
  const includeSnapshot = document.getElementById("parentIncludeSnapshotCheck")?.checked;
  if (!text) return;

  let snapshot = "";
  if (includeSnapshot) {
    const stat = getStudentAttendanceStats(roll);
    const marksAvg = getStudentMarksAverage(roll);
    snapshot = `Child Roll #${roll} (${s?.name || ""}) • Attendance: ${stat.percentage}% (${stat.presentDays}/${stat.totalDays} days) • Marks Avg: ${marksAvg}% (${computeGradeFromPercent(marksAvg)})`;
  }

  let conv = parentConversations.find(c => String(c.rollNumber) === String(roll));
  if (!conv) {
    conv = {
      id: `CONV-${Date.now()}`,
      rollNumber: roll,
      studentName: s?.name || currentUser.childName || `Roll #${roll}`,
      parentName: currentUser.displayName,
      topic,
      updatedAt: todayDateString(),
      messages: []
    };
    parentConversations.unshift(conv);
  }

  conv.topic = topic;
  conv.updatedAt = todayDateString();
  conv.messages.push({
    id: `MSG-${Date.now()}`,
    senderRole: "parent",
    senderName: currentUser.displayName,
    topic,
    text,
    snapshot,
    sentAt: formatDateDisplay(todayDateString())
  });

  saveToStorage();
  updateParentMessagesBadge();
  document.getElementById("parentMessageForm")?.reset();
  const snapChk = document.getElementById("parentIncludeSnapshotCheck");
  if (snapChk) snapChk.checked = true;
  renderParentMessagesPage();
  toast("Sent child performance message to Faculty!", "success");
}

function renderTeacherParentChatPage() {
  if (!hasPermission("reply_parent_conversation")) {
    showRbacDenied("View Parent-Faculty Conversations", "Faculty or ITDA District Admin");
    return;
  }

  const listEl = document.getElementById("teacherParentChatList");
  const adminBadge = document.getElementById("teacherParentChatAdminBadge");
  const isAdmin = hasPermission("delete_parent_conversation");
  if (adminBadge) {
    adminBadge.textContent = isAdmin ? "🏛️ ITDA Admin: View, Reply & Delete" : "👨‍🏫 Faculty: Read & Reply Only";
  }
  if (!listEl) return;

  const query = document.getElementById("parentChatSearchInput")?.value.trim().toLowerCase() || "";
  const filtered = parentConversations.filter(c => {
    if (!query) return true;
    const msgHay = (c.messages || []).map(m => m.text).join(" ").toLowerCase();
    return String(c.rollNumber).toLowerCase().includes(query) ||
      String(c.studentName || "").toLowerCase().includes(query) ||
      String(c.parentName || "").toLowerCase().includes(query) ||
      msgHay.includes(query);
  });

  listEl.innerHTML = "";
  if (filtered.length === 0) {
    listEl.innerHTML = `<div class="card" style="text-align:center; padding:32px; color:var(--text-muted);">No parent–faculty conversations found.</div>`;
    return;
  }

  filtered.forEach(conv => {
    const card = document.createElement("div");
    card.className = "parent-conv-card";
    const safeConvId = escapeHtml(conv.id);

    const msgsHtml = (conv.messages || []).map(m => {
      const roleLabel = m.senderRole === "admin" ? "🏛️ ITDA Admin" : (m.senderRole === "teacher" ? "👨‍🏫 Faculty" : "👪 Parent");
      return `
        <div class="chat-bubble ${escapeHtml(m.senderRole)}">
          <div class="chat-bubble-head">
            <span>${roleLabel} • ${escapeHtml(m.senderName)} (${escapeHtml(m.sentAt)})</span>
            ${isAdmin ? `<button type="button" class="btn btn-sm btn-ghost-danger" style="padding:2px 6px; font-size:10px;" onclick="deleteParentMessage('${safeConvId}', '${escapeHtml(m.id)}')" title="Delete Message (ITDA Admin)">🗑</button>` : ''}
          </div>
          ${m.topic && m.topic !== "Reply" ? `<div class="text-xs" style="font-weight:700; color:var(--primary); margin-bottom:3px;">Topic: ${escapeHtml(m.topic)}</div>` : ''}
          <div>${escapeHtml(m.text)}</div>
          ${m.snapshot ? `<div class="chat-snapshot-pill">📊 ${escapeHtml(m.snapshot)}</div>` : ''}
        </div>
      `;
    }).join("");

    card.innerHTML = `
      <div class="card-head" style="margin-bottom:12px;">
        <div>
          <h3 class="card-title">Roll #${escapeHtml(conv.rollNumber)} — ${escapeHtml(conv.studentName)}</h3>
          <p class="card-subtitle">Parent: ${escapeHtml(conv.parentName)} • Topic: ${escapeHtml(conv.topic || "Performance")}</p>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <span class="badge badge-subtle">${(conv.messages || []).length} msgs</span>
          ${isAdmin ? `<button type="button" class="btn btn-sm btn-ghost-danger" onclick="deleteParentConversation('${safeConvId}')">🗑 Delete Conversation</button>` : ''}
        </div>
      </div>

      <div class="chat-thread-list">${msgsHtml}</div>

      <form onsubmit="handleStaffReplyToParent(event, '${safeConvId}')" style="display:flex; gap:8px; flex-wrap:wrap;">
        <input type="text" id="replyInput_${safeConvId}" class="form-input" style="flex:1; min-width:220px;" placeholder="Reply to parent as ${escapeHtml(currentUser.displayName)}..." required>
        <button type="submit" class="btn btn-primary btn-sm">Send Reply</button>
      </form>
    `;
    listEl.appendChild(card);
  });
}

function handleStaffReplyToParent(event, convId) {
  event.preventDefault();
  if (!hasPermission("reply_parent_conversation")) {
    showRbacDenied("Reply to Parent Conversation", "Faculty / ITDA Admin");
    return;
  }
  const conv = parentConversations.find(c => String(c.id) === String(convId));
  const inp = document.getElementById(`replyInput_${convId}`);
  const text = inp?.value.trim() || "";
  if (!conv || !text) return;

  conv.updatedAt = todayDateString();
  conv.messages.push({
    id: `MSG-${Date.now()}`,
    senderRole: currentUser.role === "admin" ? "admin" : "teacher",
    senderName: currentUser.displayName,
    topic: "Reply",
    text,
    snapshot: "",
    sentAt: formatDateDisplay(todayDateString())
  });

  saveToStorage();
  renderTeacherParentChatPage();
  toast(`Replied to ${conv.parentName} (Roll #${conv.rollNumber}).`, "success");
}

function deleteParentConversation(convId) {
  if (!hasPermission("delete_parent_conversation")) {
    showRbacDenied("Delete Parent-Faculty Conversation", "ITDA District Admin Only");
    return;
  }
  const conv = parentConversations.find(c => String(c.id) === String(convId));
  if (!conv) return;
  if (!confirm(`Delete entire Parent–Faculty conversation for ${conv.studentName} (Roll #${conv.rollNumber})?`)) return;
  parentConversations = parentConversations.filter(c => String(c.id) !== String(convId));
  saveToStorage();
  updateParentMessagesBadge();
  renderTeacherParentChatPage();
  toast("Deleted Parent–Faculty conversation.", "info");
}

function deleteParentMessage(convId, msgId) {
  if (!hasPermission("delete_parent_conversation")) {
    showRbacDenied("Delete Conversation Message", "ITDA District Admin Only");
    return;
  }
  const conv = parentConversations.find(c => String(c.id) === String(convId));
  if (!conv) return;
  conv.messages = (conv.messages || []).filter(m => String(m.id) !== String(msgId));
  if (conv.messages.length === 0) {
    parentConversations = parentConversations.filter(c => String(c.id) !== String(convId));
  }
  saveToStorage();
  updateParentMessagesBadge();
  renderTeacherParentChatPage();
  toast("Deleted message from conversation.", "info");
}

// ========================================================
// ITDA ADMIN SCHOOL & COLLEGE REFERRALS ENGINE
// ========================================================
function seedDefaultReferrals() {
  studentReferrals = [
    {
      id: "REF-101",
      studentName: "K. SRAVANI",
      guardianName: "Mr. K. Raju",
      parentContact: "+91 94401 11223",
      village: "Hukumpeta, ASR District",
      institutionType: "Junior College (Intermediate)",
      targetInstitution: "APTWRS Junior College, Paderu",
      courseClass: "Intermediate MPC (1st Year)",
      reason: "ITDA Tribal Welfare Hostel & Merit Seat Referral",
      referredBy: "Project Officer (I/C) • ITDA Paderu",
      referredAt: formatDateDisplay(todayDateString()),
      status: "Referred"
    },
    {
      id: "REF-102",
      studentName: "G. NAGESWARA RAO",
      guardianName: "Mr. G. Appa Rao",
      parentContact: "+91 94402 33445",
      village: "Chintapalli, ASR District",
      institutionType: "Degree / B.Tech College",
      targetInstitution: "Andhra University College of Engineering, Visakhapatnam",
      courseClass: "B.Tech Computer Science",
      reason: "ITDA Post-Matric Scholarship Sponsorship & Admission Referral",
      referredBy: "Project Officer (I/C) • ITDA Paderu",
      referredAt: formatDateDisplay(todayDateString()),
      status: "Referred"
    }
  ];
}

function updateReferralsBadge() {
  const badge = document.getElementById("referralsCounter");
  if (!badge) return;
  const openCount = (studentReferrals || []).filter(r => r.status === "Referred").length;
  badge.textContent = String(openCount);
}

function openReferralModal() {
  if (!hasPermission("refer_student")) {
    showRbacDenied(
      "Refer Student to School / College",
      "ITDA District Admin Only (Teachers can enroll referred students)"
    );
    return;
  }
  const modal = document.getElementById("referralModal");
  const form = document.getElementById("referralForm");
  if (form) form.reset();
  if (modal) modal.showModal();
}

function closeReferralModal() {
  const modal = document.getElementById("referralModal");
  if (modal) modal.close();
}

function handleSaveReferral(event) {
  event.preventDefault();
  if (!hasPermission("refer_student")) {
    showRbacDenied("Issue School / College Referral", "ITDA District Admin Only");
    return;
  }
  const studentName = document.getElementById("refStudentName")?.value.trim() || "";
  const targetInstitution = document.getElementById("refTargetInstitution")?.value.trim() || "";
  const courseClass = document.getElementById("refCourseClass")?.value.trim() || "";
  if (!studentName || !targetInstitution || !courseClass) return;

  const entry = {
    id: `REF-${Math.floor(100 + Math.random() * 900)}-${Date.now().toString().slice(-3)}`,
    studentName,
    guardianName: document.getElementById("refGuardianName")?.value.trim() || "Guardian",
    parentContact: document.getElementById("refParentPhone")?.value.trim() || "",
    village: document.getElementById("refVillage")?.value.trim() || "ASR Agency",
    institutionType: document.getElementById("refInstitutionType")?.value || "Other School / College (Anywhere)",
    targetInstitution,
    courseClass,
    reason: document.getElementById("refReason")?.value.trim() || "ITDA Official Admission Referral",
    referredBy: currentUser?.displayName || "Project Officer (I/C) • ITDA Paderu",
    referredAt: formatDateDisplay(todayDateString()),
    status: "Referred"
  };

  studentReferrals.unshift(entry);
  saveToStorage();
  updateReferralsBadge();
  closeReferralModal();
  renderReferralsPage();
  toast(`Issued referral (${entry.id}) for ${studentName} to ${targetInstitution}!`, "success");
}

function renderReferralsPage() {
  const tbody = document.getElementById("referralsTableTbody");
  const createBtn = document.getElementById("referralsCreateBtn");
  const isAdmin = hasPermission("refer_student");
  const canAdmit = hasPermission("add_student");
  if (createBtn) {
    createBtn.classList.toggle("hidden", !isAdmin);
  }
  if (!tbody) return;

  const query = document.getElementById("referralSearchInput")?.value.trim().toLowerCase() || "";
  const filtered = (studentReferrals || []).filter(r => {
    if (!query) return true;
    return [r.id, r.studentName, r.guardianName, r.targetInstitution, r.village, r.courseClass, r.institutionType]
      .some(v => String(v || "").toLowerCase().includes(query));
  });

  tbody.innerHTML = "";
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:28px; color:var(--text-muted);">No ITDA student referrals found.</td></tr>`;
    return;
  }

  filtered.forEach(r => {
    const tr = document.createElement("tr");
    const isEnrolled = r.status && r.status !== "Referred";
    const statusBadge = isEnrolled
      ? `<span class="badge badge-success">✓ ${escapeHtml(r.status)}${r.admittedRoll ? ` (Roll #${escapeHtml(r.admittedRoll)})` : ""}</span>`
      : `<span class="badge badge-warning">Referred • Pending Admission</span>`;

    tr.innerHTML = `
      <td><b>${escapeHtml(r.id)}</b><div class="student-table-sub">${escapeHtml(r.referredAt || "")}</div></td>
      <td>
        <div class="student-table-name">${escapeHtml(r.studentName)}</div>
        <div class="student-table-sub">Guardian: ${escapeHtml(r.guardianName || "—")} • ${escapeHtml(r.village || "ASR")}</div>
        ${r.parentContact ? `<div style="margin-top:4px;">${renderParentContactWidget({ rollNumber: r.id, name: r.studentName, parentContact: r.parentContact }, "ref")}</div>` : ""}
      </td>
      <td>
        <div class="student-table-name">${escapeHtml(r.targetInstitution)}</div>
        <div class="student-table-sub">${escapeHtml(r.institutionType)}</div>
      </td>
      <td><b>${escapeHtml(r.courseClass)}</b></td>
      <td><span class="text-sm">${escapeHtml(r.reason)}</span></td>
      <td>${statusBadge}</td>
      <td style="text-align:center;">
        <div style="display:flex; gap:6px; justify-content:center; flex-wrap:wrap;">
          ${canAdmit && !isEnrolled ? `<button type="button" class="btn btn-sm btn-outline-success" onclick="admitReferredStudent('${escapeHtml(r.id)}')">✓ Admit to Class</button>` : ""}
          ${isAdmin ? `<button type="button" class="btn btn-sm btn-ghost-danger" onclick="deleteReferral('${escapeHtml(r.id)}')" title="Remove Referral">🗑</button>` : ""}
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

function admitReferredStudent(refId) {
  if (!hasPermission("add_student")) {
    showRbacDenied("Admit Referred Student to Class Register", "Faculty / Teacher Only");
    return;
  }
  const ref = (studentReferrals || []).find(r => String(r.id) === String(refId));
  if (!ref) return;
  openAdmissionModal();
  activeReferralAdmissionId = ref.id;

  const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  setVal("admissionName", ref.studentName || "");
  setVal("admissionFather", ref.guardianName || "");
  setVal("admissionVillage", ref.village || "");
  setVal("admissionClass", ref.courseClass || "B.Tech Computer Science");
  setVal("admissionParentPhone", ref.parentContact || "");
  setVal("admissionParentWhatsapp", ref.parentContact || "");
  toast(`Pre-filled admission form from Referral ${ref.id}. Complete roll & details to enroll.`, "info");
}

function deleteReferral(refId) {
  if (!hasPermission("refer_student")) {
    showRbacDenied("Delete Student Referral", "ITDA District Admin Only");
    return;
  }
  studentReferrals = (studentReferrals || []).filter(r => String(r.id) !== String(refId));
  saveToStorage();
  updateReferralsBadge();
  renderReferralsPage();
  toast(`Removed referral ${refId}.`, "info");
}
