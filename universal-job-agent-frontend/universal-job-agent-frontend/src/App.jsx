
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  NavLink,
  useNavigate
} from "react-router-dom";

import { useState, useEffect, useCallback } from "react";

import Login from "./pages/Login";
import Register from "./pages/Register";
import SettingsPage from "./pages/Settings";
import Applications from "./components/Applications";
import api from "./services/api";

import {
  LayoutDashboard,
  Search,
  FileText,
  Briefcase,
  Settings,
  Bell,
  UserCircle,
  TrendingUp,
  Users,
  Target,
  Clock,
  MapPin,
  ArrowUpRight,
  Sparkles,
  ChevronRight,
  LogOut,
  Filter,
  MapPinned
} from "lucide-react";

import "./App.css";

// ======================================
// GET LOGGED-IN USER
// ======================================

function getCurrentUser() {
  try {
    const storedUser = localStorage.getItem("user");

    if (!storedUser) return null;

    const user = JSON.parse(storedUser);

    if (!user?.userId || !user?.email) return null;

    return user;
  } catch (error) {
    console.error("Error reading user:", error);
    return null;
  }
}

// ======================================
// NORMALIZE SKILLS
// ======================================

function normalizeSkill(skill) {
  return String(skill || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

// ======================================
// EXTRACT SKILLS SAFELY
// ======================================

function extractSkills(value) {
  if (!value) return [];

  if (Array.isArray(value)) {
    return [
      ...new Set(
        value
          .filter((item) => typeof item === "string")
          .map((item) => item.trim())
          .filter(Boolean)
      )
    ];
  }

  if (typeof value === "object") {
    // Only extract known skill fields, not every JSON property.
    const skillFields = [
      "skills",
      "technicalSkills",
      "programmingLanguages",
      "tools",
      "technologies",
      "frameworks"
    ];

    const collected = [];

    skillFields.forEach((field) => {
      if (value[field]) {
        collected.push(...extractSkills(value[field]));
      }
    });

    if (value.analysis && typeof value.analysis === "object") {
      collected.push(...extractSkills(value.analysis));
    }

    return [...new Set(collected)];
  }

  if (typeof value !== "string") return [];

  const trimmed = value.trim();

  if (!trimmed) return [];

  try {
    const parsed = JSON.parse(trimmed);

    if (Array.isArray(parsed)) {
      return extractSkills(parsed);
    }

    if (parsed && typeof parsed === "object") {
      return extractSkills(parsed);
    }
  } catch {
    // Continue with delimited string parsing.
  }

  return [
    ...new Set(
      trimmed
        .split(/[,;|\n]+/)
        .map((skill) => skill.trim())
        .filter(Boolean)
    )
  ];
}

// ======================================
// CAREER ROLE CATALOG
// ======================================

const roleCatalog = [
  {
    title: "Python Developer",
    skills: ["Python", "Django", "Flask", "SQL"],
    keywords: ["python", "django", "flask", "backend", "scripting"]
  },
  {
    title: "Java Developer",
    skills: ["Java", "Spring Boot", "SQL", "OOP"],
    keywords: ["java", "spring boot", "object oriented"]
  },
  {
    title: "Full Stack Developer",
    skills: ["HTML", "CSS", "JavaScript", "React", "SQL"],
    keywords: ["full stack", "frontend", "backend", "web application"]
  },
  {
    title: "Backend Developer",
    skills: ["Java", "Python", "Spring Boot", "Django", "SQL"],
    keywords: ["backend", "rest api", "server", "database"]
  },
  {
    title: "Frontend Developer",
    skills: ["HTML", "CSS", "JavaScript", "React"],
    keywords: ["frontend", "user interface", "web design", "responsive"]
  },
  {
    title: "Data Analyst",
    skills: ["Python", "SQL", "Excel", "Power BI"],
    keywords: ["data analysis", "analytics", "visualization", "reporting"]
  },
  {
    title: "Software Developer",
    skills: ["Java", "Python", "C++", "SQL", "DSA"],
    keywords: ["software", "programming", "algorithms", "application development"]
  },
  {
    title: "Machine Learning Engineer",
    skills: ["Python", "Machine Learning", "Pandas", "NumPy", "PyTorch"],
    keywords: ["machine learning", "artificial intelligence", "model training", "prediction"]
  }
];

// ======================================
// RECOMMEND ROLES FROM RESUME
// ======================================

function getRecommendedRoles(userSkills, resumeProfileText = "") {
  const normalizedSkills = new Set(
    userSkills.map(normalizeSkill)
  );

  return roleCatalog
    .map((role) => {
      const matchedSkills = role.skills.filter((skill) =>
        normalizedSkills.has(normalizeSkill(skill))
      );

      const missingSkills = role.skills.filter(
        (skill) => !matchedSkills.includes(skill)
      );

      const matchedKeywords = role.keywords.filter((keyword) =>
        resumeProfileText.includes(keyword.toLowerCase())
      );

      const skillScore =
        (matchedSkills.length / role.skills.length) * 80;

      const contextScore =
        (matchedKeywords.length / role.keywords.length) * 20;

      const matchPercentage = Math.min(
        100,
        Math.round(skillScore + contextScore)
      );

      return {
        ...role,
        matchedSkills,
        missingSkills,
        matchPercentage
      };
    })
    .filter(
      (role) =>
        role.matchedSkills.length > 0 ||
        role.matchPercentage >= 20
    )
    .sort(
      (a, b) => b.matchPercentage - a.matchPercentage
    )
    .slice(0, 5);
}

// ======================================
// GET RESUME ANALYSIS
// ======================================

async function getLatestResumeAnalysis(userId) {
  const response = await api.get(
    `/api/resumes/user/${userId}`
  );

  const resumes = Array.isArray(response.data)
    ? response.data
    : [];

  if (resumes.length === 0) {
    return null;
  }

  const sortedResumes = [...resumes].sort((a, b) => {
    return (
      new Date(b.uploadedAt || 0).getTime() -
      new Date(a.uploadedAt || 0).getTime()
    );
  });

  const latestResume = sortedResumes[0];

  if (!latestResume.resumeId) {
    throw new Error("Latest resume ID is missing.");
  }

  const analysisResponse = await api.get(
    `/api/resumes/${userId}/${latestResume.resumeId}/analyze`
  );

  const analysis = analysisResponse.data?.analysis;

  if (
    analysisResponse.data?.status !== "success" ||
    !analysis
  ) {
    throw new Error(
      analysisResponse.data?.message ||
      "Resume analysis could not be completed."
    );
  }

  return {
    resume: latestResume,
    analysis
  };
}

// ======================================
// JOB MATCHING
// ======================================

function calculateJobMatch(job, userSkills) {
  const requiredSkills = Array.isArray(job.requiredSkills)
    ? job.requiredSkills
    : [];

  const normalizedUserSkills = new Set(
    userSkills.map(normalizeSkill)
  );

  const matchedSkills = requiredSkills.filter((skill) =>
    normalizedUserSkills.has(normalizeSkill(skill))
  );

  const matchPercentage = requiredSkills.length
    ? Math.round(
        (matchedSkills.length / requiredSkills.length) * 100
      )
    : 0;

  return {
    ...job,
    requiredSkills,
    matchedSkills,
    matchPercentage
  };
}

// ======================================
// PROTECTED ROUTE
// ======================================

function ProtectedRoute({ children }) {
  if (!getCurrentUser()) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// ======================================
// SIDEBAR
// ======================================

function Sidebar() {
  const navigate = useNavigate();

  const user = getCurrentUser();
  const userName = user?.fullName || "Job Seeker";

  const handleLogout = () => {
    if (!window.confirm("Are you sure you want to logout?")) {
      return;
    }

    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("authToken");

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("authToken");

    navigate("/login", { replace: true });
  };

  const navClass = ({ isActive }) =>
    `nav-item ${isActive ? "active" : ""}`;

  return (
    <aside className="sidebar">
      <div
        className="logo"
        onClick={() => navigate("/dashboard")}
        style={{ cursor: "pointer" }}
      >
        <div className="logo-icon">
          <Sparkles size={23} />
        </div>

        <span>
          JobAgent<span className="logo-dot">.</span>
        </span>
      </div>

      <p className="menu-label">MENU</p>

      <nav className="nav-menu">
        <NavLink to="/dashboard" className={navClass}>
          <LayoutDashboard size={19} />
          Dashboard
        </NavLink>

        <NavLink to="/jobs" className={navClass}>
          <Search size={19} />
          Find Jobs
        </NavLink>

        <NavLink to="/resume" className={navClass}>
          <FileText size={19} />
          My Resume
        </NavLink>

        <NavLink to="/applications" className={navClass}>
          <Briefcase size={19} />
          Applications
        </NavLink>
      </nav>

      <p className="menu-label settings-label">
        PREFERENCES
      </p>

      <nav className="nav-menu">
        <NavLink to="/settings" className={navClass}>
          <Settings size={19} />
          Settings
        </NavLink>
      </nav>

      <div className="sidebar-bottom">
        <div className="upgrade-card">
          <Sparkles size={22} />

          <h3>AI Career Assistant</h3>

          <p>
            Discover career roles that match your resume.
          </p>

          <button
            type="button"
            onClick={() => navigate("/jobs")}
          >
            Explore Features
          </button>
        </div>

        <div className="profile">
          <div className="avatar">
            {userName.charAt(0).toUpperCase()}
          </div>

          <div>
            <h4>{userName}</h4>
            <p>Job Seeker</p>
          </div>
        </div>

        <button
          className="logout-button"
          onClick={handleLogout}
          type="button"
        >
          <LogOut size={19} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}

// ======================================
// COMMON APP LAYOUT
// ======================================

function AppLayout({ children }) {
  return (
    <div className="app-container">
      <Sidebar />
      {children}
    </div>
  );
}

// ======================================
// DASHBOARD
// ======================================

function Dashboard() {
  const navigate = useNavigate();

  const user = getCurrentUser();
  const userName = user?.fullName || "Job Seeker";
  const userId = user?.userId;

  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [applicationError, setApplicationError] = useState("");

  const [notificationOpen, setNotificationOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [resumeScore, setResumeScore] = useState(null);
  const [resumeSkills, setResumeSkills] = useState([]);
  const [resumeProfileText, setResumeProfileText] = useState("");
  const [resumeLoading, setResumeLoading] = useState(true);
  const [resumeError, setResumeError] = useState("");

  // LOAD APPLICATIONS

  const loadDashboardApplications = useCallback(async () => {
    if (!userId) {
      setApplications([]);
      setApplicationsLoading(false);
      return;
    }

    try {
      setApplicationsLoading(true);
      setApplicationError("");

      const response = await api.get(
        `/api/applications/user/${userId}`
      );

      setApplications(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (error) {
      console.error("Unable to load applications:", error);

      setApplicationError(
        error.response?.data?.message ||
        "Unable to load application statistics."
      );
    } finally {
      setApplicationsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadDashboardApplications();
  }, [loadDashboardApplications]);

  // LOAD RESUME

  const loadDashboardResume = useCallback(async () => {
    if (!userId) {
      setResumeLoading(false);
      return;
    }

    try {
      setResumeLoading(true);
      setResumeError("");

      const result = await getLatestResumeAnalysis(userId);

      if (!result) {
        setResumeScore(null);
        setResumeSkills([]);
        setResumeProfileText("");
        setResumeError("Upload a resume to receive recommendations.");
        return;
      }

      const { analysis } = result;

      const score = Number(analysis.score);

      setResumeScore(
        Number.isFinite(score)
          ? Math.max(0, Math.min(100, score))
          : null
      );

      const skills = extractSkills(analysis.skills).length > 0
        ? extractSkills(analysis.skills)
        : extractSkills(result.resume.skills);

      setResumeSkills(skills);
      setResumeProfileText(
        JSON.stringify(analysis).toLowerCase()
      );

      if (skills.length === 0) {
        setResumeError(
          "Resume analyzed, but no skills were identified."
        );
      }
    } catch (error) {
      console.error("Unable to analyze dashboard resume:", error);

      setResumeScore(null);
      setResumeSkills([]);
      setResumeProfileText("");

      setResumeError(
        error.response?.data?.message ||
        error.message ||
        "Unable to analyze your resume."
      );
    } finally {
      setResumeLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadDashboardResume();
  }, [loadDashboardResume]);

  // APPLICATION STATISTICS

  const totalApplications = applications.length;

  const countStatus = (status) =>
    applications.filter(
      (application) =>
        application.status?.trim().toLowerCase() ===
        status.toLowerCase()
    ).length;

  const appliedCount = countStatus("applied");
  const underReviewCount = countStatus("under review");
  const interviewCount = countStatus("interview");
  const selectedCount = countStatus("selected");
  const rejectedCount = countStatus("rejected");

  // RESUME-BASED ROLE RECOMMENDATIONS

  const recommendedRoles = getRecommendedRoles(
    resumeSkills,
    resumeProfileText
  );

  // RECENT APPLICATIONS

  const recentApplications = [...applications]
    .sort((a, b) => {
      const dateA = new Date(
        a.updatedAt || a.createdAt || 0
      ).getTime();

      const dateB = new Date(
        b.updatedAt || b.createdAt || 0
      ).getTime();

      return dateB - dateA;
    })
    .slice(0, 3);

  const handleLogout = () => {
    if (!window.confirm("Are you sure you want to logout?")) {
      return;
    }

    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("authToken");

    sessionStorage.removeItem("token");
    sessionStorage.removeItem("authToken");

    navigate("/login", { replace: true });
  };

  return (
    <main className="main-content">
      <header className="topbar">
        <div>
          <p className="breadcrumb">Pages / Dashboard</p>
          <h2>Dashboard</h2>
        </div>

        <div className="topbar-right">
          <div style={{ position: "relative" }}>
            <button
              className="notification"
              type="button"
              aria-label="Notifications"
              onClick={() => {
                setNotificationOpen(!notificationOpen);
                setProfileOpen(false);
              }}
            >
              <Bell size={20} />

              {applications.length > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: "5px",
                    right: "5px",
                    width: "8px",
                    height: "8px",
                    background: "#ef4444",
                    borderRadius: "50%"
                  }}
                />
              )}
            </button>

            {notificationOpen && (
              <div className="dropdown-panel">
                <h3>Notifications</h3>

                {applicationsLoading ? (
                  <p>Loading notifications...</p>
                ) : recentApplications.length > 0 ? (
                  recentApplications.map((application) => (
                    <div
                      key={application.applicationId}
                      className="dropdown-item"
                    >
                      <strong>
                        {application.jobTitle || "Job Application"}
                      </strong>

                      <p>
                        {application.companyName || "Company"}
                      </p>

                      <span>
                        Status: {application.status || "Applied"}
                      </span>
                    </div>
                  ))
                ) : (
                  <p>No notifications yet.</p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setNotificationOpen(false);
                    navigate("/applications");
                  }}
                >
                  View Applications
                </button>
              </div>
            )}
          </div>

          <div style={{ position: "relative" }}>
            <button
              type="button"
              className="topbar-user"
              onClick={() => {
                setProfileOpen(!profileOpen);
                setNotificationOpen(false);
              }}
            >
              <UserCircle size={32} />
              <span>{userName}</span>
            </button>

            {profileOpen && (
              <div className="dropdown-panel">
                <h4>{userName}</h4>
                <p>{user?.email || ""}</p>

                <button
                  type="button"
                  onClick={() => navigate("/settings")}
                >
                  <Settings size={16} />
                  Profile / Settings
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* WELCOME */}

      <section className="welcome-section">
        <div>
          <p className="welcome-label">
            YOUR CAREER JOURNEY STARTS HERE
          </p>

          <h1>Welcome back, {userName}! 👋</h1>

          <p>
            Discover opportunities, track your applications
            and move closer to your dream job.
          </p>
        </div>

        <button
          className="primary-button"
          type="button"
          onClick={() => navigate("/jobs")}
        >
          <Search size={18} />
          Find Jobs
        </button>
      </section>

      {/* STATISTICS */}

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span>Total Applications</span>
            <div className="stat-icon purple">
              <Briefcase size={21} />
            </div>
          </div>

          <h2>
            {applicationsLoading ? "..." : totalApplications}
          </h2>

          <p>
            <TrendingUp size={15} />
            Applications submitted
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Recommended Roles</span>
            <div className="stat-icon blue">
              <Target size={21} />
            </div>
          </div>

          <h2>
            {resumeLoading ? "..." : recommendedRoles.length}
          </h2>

          <p>
            <Sparkles size={15} />
            Based on resume analysis
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Interviews</span>
            <div className="stat-icon green">
              <Users size={21} />
            </div>
          </div>

          <h2>
            {applicationsLoading ? "..." : interviewCount}
          </h2>

          <p>
            <TrendingUp size={15} />
            Interview opportunities
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span>Resume Score</span>
            <div className="stat-icon orange">
              <FileText size={21} />
            </div>
          </div>

          <h2>
            {resumeLoading
              ? "..."
              : resumeScore !== null
                ? `${resumeScore}%`
                : "N/A"}
          </h2>

          <p>
            <TrendingUp size={15} />
            Resume analysis
          </p>
        </div>
      </section>

      {applicationError && (
        <div className="resume-error">
          {applicationError}

          <button
            type="button"
            onClick={loadDashboardApplications}
          >
            Retry
          </button>
        </div>
      )}

      {resumeError && (
        <div className="resume-warning">
          <span>{resumeError}</span>

          <button
            type="button"
            onClick={() => navigate("/resume")}
          >
            Go to My Resume
          </button>
        </div>
      )}

      {/* RECOMMENDED ROLES AND ACTIVITY */}

      <section className="content-grid">
        <div className="jobs-section">
          <div className="section-heading">
            <div>
              <h2>Recommended Career Roles</h2>
              <p>
                Roles matched against your analyzed resume
              </p>
            </div>

            <button
              type="button"
              className="activity-link"
              onClick={() => navigate("/jobs")}
            >
              View all <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="job-list">
            {resumeLoading ? (
              <p>Analyzing your resume...</p>
            ) : recommendedRoles.length > 0 ? (
              recommendedRoles.slice(0, 3).map((role) => (
                <div className="job-card" key={role.title}>
                  <div className="company-logo">
                    <Briefcase size={22} />
                  </div>

                  <div className="job-details">
                    <h3>{role.title}</h3>

                    <p>
                      {role.matchedSkills.length} matching skills
                    </p>

                    <div className="job-meta">
                      <span>
                        {role.matchedSkills.join(", ") ||
                          "No exact skill match"}
                      </span>
                    </div>
                  </div>

                  <div className="job-match">
                    <strong>{role.matchPercentage}%</strong>
                    <span>Profile match</span>
                  </div>

                  <button
                    className="apply-button"
                    type="button"
                    onClick={() => navigate("/jobs")}
                  >
                    Explore
                  </button>
                </div>
              ))
            ) : (
              <div className="empty-dashboard">
                <Target size={32} />

                <h3>No recommendations yet</h3>

                <p>
                  Upload and analyze your resume to discover
                  suitable career roles.
                </p>

                <button
                  className="apply-button"
                  type="button"
                  onClick={() => navigate("/resume")}
                >
                  Analyze My Resume
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RECENT ACTIVITY */}

        <div className="activity-section">
          <div className="section-heading">
            <div>
              <h2>Recent Activity</h2>
              <p>Your application updates</p>
            </div>
          </div>

          {applicationsLoading ? (
            <p>Loading recent activity...</p>
          ) : recentApplications.length > 0 ? (
            recentApplications.map((application) => (
              <div
                className="activity-item"
                key={application.applicationId}
              >
                <div className="activity-icon green">
                  <Briefcase size={17} />
                </div>

                <div>
                  <h4>
                    {application.jobTitle || "Job Application"}
                  </h4>

                  <p>
                    {application.companyName || "Company"}
                  </p>

                  <span>
                    <Clock size={13} />
                    {application.status || "Applied"}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="activity-item">
              <div className="activity-icon green">
                <Briefcase size={17} />
              </div>

              <div>
                <h4>No applications yet</h4>
                <p>Add your first job application.</p>
              </div>
            </div>
          )}

          <button
            className="activity-link"
            type="button"
            onClick={() => navigate("/applications")}
          >
            View applications
            <ChevronRight size={16} />
          </button>
        </div>
      </section>

      {/* APPLICATION OVERVIEW */}

      <section className="application-overview">
        <div className="section-heading">
          <div>
            <h2>Application Overview</h2>
            <p>Your current application status summary</p>
          </div>

          <button
            type="button"
            className="activity-link"
            onClick={() => navigate("/applications")}
          >
            Manage Applications
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="overview-grid">
          <div>
            <h2>{applicationsLoading ? "..." : appliedCount}</h2>
            <p>Applied</p>
          </div>

          <div>
            <h2>{applicationsLoading ? "..." : underReviewCount}</h2>
            <p>Under Review</p>
          </div>

          <div>
            <h2>{applicationsLoading ? "..." : interviewCount}</h2>
            <p>Interviews</p>
          </div>

          <div>
            <h2>{applicationsLoading ? "..." : selectedCount}</h2>
            <p>Selected</p>
          </div>

          <div>
            <h2>{applicationsLoading ? "..." : rejectedCount}</h2>
            <p>Rejected</p>
          </div>
        </div>
      </section>

      {/* CAREER BANNER */}

      <section className="career-banner">
        <div>
          <div className="banner-label">
            <Sparkles size={16} />
            RESUME BASED
          </div>

          <h2>Take the next step in your career!</h2>

          <p>
            Analyze your resume and explore official company
            career websites.
          </p>

          <button
            type="button"
            onClick={() => navigate("/jobs")}
          >
            Explore Career Opportunities
            <ArrowUpRight size={17} />
          </button>
        </div>

        <div className="banner-art">
          <Target size={90} strokeWidth={1.2} />
        </div>
      </section>

      <footer className="footer">
        © 2026 Universal AI Job Agent. All rights reserved.
      </footer>
    </main>
  );
}

// ======================================
// FIND JOBS COMPONENT
// ======================================

function FindJobs() {
  const [searchTerm, setSearchTerm] = useState("");
  const [location, setLocation] = useState("All Locations");
  const [jobType, setJobType] = useState("All Types");

  const [jobs, setJobs] = useState([]);
  const [careerPortals, setCareerPortals] = useState([]);
  const [userSkills, setUserSkills] = useState([]);
  const [resumeProfileText, setResumeProfileText] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [portalError, setPortalError] = useState("");
  const [resumeMessage, setResumeMessage] = useState("");

  // LOAD ALL FIND JOBS DATA

  const loadJobs = useCallback(async () => {
    setLoading(true);
    setError("");
    setPortalError("");
    setResumeMessage("");

    // Load saved vacancies

    try {
      const response = await api.get("/api/jobs");

      setJobs(
        Array.isArray(response.data)
          ? response.data.filter((job) => job.active !== false)
          : []
      );
    } catch (err) {
      console.error("Unable to load jobs:", err);

      setJobs([]);

      setError(
        "Unable to load saved vacancies. Please check your backend."
      );
    }

    // Load official company portals

    try {
      const response = await api.get("/api/career-portals");

      setCareerPortals(
        Array.isArray(response.data)
          ? response.data
          : []
      );
    } catch (err) {
      console.error("Unable to load career portals:", err);

      setCareerPortals([]);
      setPortalError("Unable to load official company career portals.");
    }

    // Load resume analysis

    try {
      const user = getCurrentUser();

      if (!user?.userId) {
        throw new Error("Please log in again.");
      }

      const result = await getLatestResumeAnalysis(user.userId);

      if (!result) {
        setUserSkills([]);
        setResumeProfileText("");
        setResumeMessage("Upload a resume to receive recommendations.");
      } else {
        const { resume, analysis } = result;

        const analyzedSkills = extractSkills(analysis.skills);
        const uploadedSkills = extractSkills(resume.skills);

        const skills = analyzedSkills.length > 0
          ? analyzedSkills
          : uploadedSkills;

        setUserSkills(skills);

setResumeProfileText(
  JSON.stringify(analysis).toLowerCase()
);

if (skills.length === 0) {
  setResumeMessage(
    "Resume analyzed, but no skills were identified. Please check your resume and try again."
  );
} else {
  setResumeMessage("");
}
      }
    } catch (resumeError) {
      console.error("Resume analysis unavailable:", resumeError);

      setUserSkills([]);
      setResumeProfileText("");

      setResumeMessage(
        resumeError.response?.data?.message ||
        resumeError.message ||
        "Unable to analyze your resume."
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  // FILTER SAVED VACANCIES

  const filteredJobs = jobs
    .map((job) => calculateJobMatch(job, userSkills))
    .filter((job) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        job.title?.toLowerCase().includes(search) ||
        job.companyName?.toLowerCase().includes(search) ||
        job.description?.toLowerCase().includes(search) ||
        job.requiredSkills.some((skill) =>
          skill.toLowerCase().includes(search)
        );

      const matchesLocation =
        location === "All Locations" ||
        job.location?.toLowerCase() === location.toLowerCase();

      const matchesType =
        jobType === "All Types" ||
        job.employmentType?.toLowerCase() === jobType.toLowerCase();

      return matchesSearch && matchesLocation && matchesType;
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage);

  // RESUME-BASED ROLE RECOMMENDATIONS

  const recommendedRoles = getRecommendedRoles(
    userSkills,
    resumeProfileText
  );

  return (
    <main className="main-content">
      <header className="topbar">
        <div>
          <p className="breadcrumb">Pages / Find Jobs</p>
          <h2>Find Jobs</h2>
        </div>

        <div className="topbar-right">
          <div className="topbar-user">
            <UserCircle size={32} />
            <span>
              {getCurrentUser()?.fullName || "Job Seeker"}
            </span>
          </div>
        </div>
      </header>

      <section style={pageStyles.container}>
        {/* PAGE HEADING */}

        <div style={pageStyles.heading}>
          <div>
            <p style={pageStyles.eyebrow}>
              OFFICIAL COMPANY CAREERS
            </p>

            <h1 style={pageStyles.title}>
              Find Your Next Job
            </h1>

            <p style={pageStyles.subtitle}>
              Explore official company career pages and discover
              career roles matched with your resume.
            </p>
          </div>

          <div style={pageStyles.headingIcon}>
            <Search size={32} />
          </div>
        </div>

        {/* INFORMATION NOTICE */}

        <div style={pageStyles.notice}>
          <Sparkles size={19} />

          <span>
            Get resume-based career recommendations and explore
            verified vacancies through official company websites.
          </span>
        </div>

        {/* OFFICIAL CAREER PORTALS */}

        <div style={{ marginTop: "30px" }}>
          <div style={pageStyles.resultsHeading}>
            <div>
              <h2>Official Company Career Portals</h2>

              <p>
                {careerPortals.length} company career portals available
              </p>
            </div>
          </div>

          {portalError && (
            <div style={pageStyles.empty}>
              <p>{portalError}</p>
            </div>
          )}

          <div style={pageStyles.portalGrid}>
            {careerPortals.map((portal) => (
              <article
                key={portal.companyName}
                style={pageStyles.jobCard}
              >
                <div>
                  <h3 style={pageStyles.jobTitle}>
                    {portal.companyName}
                  </h3>

                  <p style={pageStyles.companyName}>
                    Official Career Website
                  </p>

                  <p style={pageStyles.description}>
                    Explore available jobs and application requirements.
                  </p>
                </div>

                <div style={pageStyles.cardBottom}>
                  <span style={pageStyles.sampleLabel}>
                    {portal.country || "Official"}
                  </span>

                  <a
                    href={portal.careerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={pageStyles.applyLink}
                  >
                    Explore Jobs
                    <ArrowUpRight size={16} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* SEARCH AND FILTERS */}

        <div style={pageStyles.searchPanel}>
          <div style={pageStyles.searchBox}>
            <Search size={20} color="#7c8498" />

            <input
              type="text"
              placeholder="Job title, company or skill..."
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
              style={pageStyles.searchInput}
            />
          </div>

          <div style={pageStyles.filters}>
            <div style={pageStyles.filterBox}>
              <MapPinned size={18} color="#7c8498" />

              <select
                value={location}
                onChange={(event) =>
                  setLocation(event.target.value)
                }
                style={pageStyles.select}
              >
                <option>All Locations</option>

                {[
                  ...new Set(
                    jobs.map((job) => job.location).filter(Boolean)
                  )
                ].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>

            <div style={pageStyles.filterBox}>
              <Filter size={18} color="#7c8498" />

              <select
                value={jobType}
                onChange={(event) =>
                  setJobType(event.target.value)
                }
                style={pageStyles.select}
              >
                <option>All Types</option>

                {[
                  ...new Set(
                    jobs
                      .map((job) => job.employmentType)
                      .filter(Boolean)
                  )
                ].map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* RESUME-BASED RECOMMENDATIONS */}

        <section style={{ marginTop: "35px", marginBottom: "35px" }}>
          <div style={pageStyles.resultsHeading}>
            <div>
              <h2>Recommended Job Roles For You</h2>

              <p>
                Career suggestions based on your resume analysis
              </p>
            </div>
          </div>

          {loading && (
            <div style={pageStyles.empty}>
              <p>Analyzing your resume and finding suitable roles...</p>
            </div>
          )}

          {!loading && resumeMessage && (
            <div style={pageStyles.empty}>
              <FileText size={35} color="#8b91a3" />

              <h3>Resume recommendations</h3>

              <p>{resumeMessage}</p>

              <button
                type="button"
                style={pageStyles.resetButton}
                onClick={() => {
                  window.location.href = "/resume";
                }}
              >
                Go to My Resume
              </button>
            </div>
          )}

          {!loading &&
            !resumeMessage &&
            recommendedRoles.length === 0 && (
              <div style={pageStyles.empty}>
                <h3>No matching roles found</h3>

                <p>
                  Add more relevant skills and project details
                  to your resume to improve recommendations.
                </p>
              </div>
            )}

          {!loading &&
            !resumeMessage &&
            recommendedRoles.length > 0 && (
              <div style={pageStyles.jobGrid}>
                {recommendedRoles.map((role) => (
                  <article
                    key={role.title}
                    style={pageStyles.jobCard}
                  >
                    <div style={pageStyles.cardTop}>
                      <div style={pageStyles.companyLogo}>
                        <Briefcase size={23} />
                      </div>

                      <div>
                        <h3 style={pageStyles.jobTitle}>
                          {role.title}
                        </h3>

                        <p style={pageStyles.companyName}>
                          Recommended career role
                        </p>
                      </div>
                    </div>

                    <div style={{ marginTop: "18px" }}>
                      <strong>
                        Resume Profile Match: {role.matchPercentage}%
                      </strong>

                      <div style={pageStyles.progressTrack}>
                        <div
                          style={{
                            ...pageStyles.progressFill,
                            width: `${role.matchPercentage}%`
                          }}
                        />
                      </div>
                    </div>

                    <div style={{ marginTop: "15px" }}>
                      <strong>Matching Skills</strong>

                      <div style={pageStyles.skills}>
                        {role.matchedSkills.map((skill) => (
                          <span
                            key={skill}
                            style={pageStyles.skill}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div style={{ marginTop: "15px" }}>
                      <strong>Skills to Improve</strong>

                      <div style={pageStyles.skills}>
                        {role.missingSkills.map((skill) => (
                          <span
                            key={skill}
                            style={{
                              ...pageStyles.skill,
                              background: "#fff2df",
                              color: "#9a6200"
                            }}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <p style={pageStyles.description}>
                      Explore the official company career portals
                      above for vacancies related to this role.
                    </p>
                  </article>
                ))}
              </div>
            )}
        </section>

        {/* SAVED VACANCIES */}

        <div style={pageStyles.resultsHeading}>
          <div>
            <h2>Available Saved Vacancies</h2>

            <p>
              {filteredJobs.length} matching vacancies found
            </p>
          </div>

          <button
            type="button"
            style={pageStyles.resetButton}
            onClick={loadJobs}
          >
            Refresh Jobs
          </button>
        </div>

        {loading && (
          <div style={pageStyles.empty}>
            <p>Loading company vacancies...</p>
          </div>
        )}

        {!loading && error && (
          <div style={pageStyles.empty}>
            <h3>Unable to load vacancies</h3>

            <p>{error}</p>

            <button
              type="button"
              style={pageStyles.resetButton}
              onClick={loadJobs}
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && filteredJobs.length > 0 && (
          <div style={pageStyles.jobGrid}>
            {filteredJobs.map((job) => (
              <article
                key={job.id}
                style={pageStyles.jobCard}
              >
                <div style={pageStyles.cardTop}>
                  <div style={pageStyles.companyLogo}>
                    {(job.companyName || "Company")
                      .substring(0, 2)
                      .toUpperCase()}
                  </div>

                  <div>
                    <h3 style={pageStyles.jobTitle}>
                      {job.title}
                    </h3>

                    <p style={pageStyles.companyName}>
                      {job.companyName}
                    </p>
                  </div>
                </div>

                <div style={pageStyles.jobMeta}>
                  <span>
                    <MapPin size={15} />
                    {job.location || "Location not specified"}
                  </span>

                  <span>
                    <Briefcase size={15} />
                    {job.employmentType || "Not specified"}
                  </span>
                </div>

                <p style={pageStyles.description}>
                  {job.description || "No job description provided."}
                </p>

                <div style={pageStyles.skills}>
                  {job.requiredSkills.map((skill) => (
                    <span
                      key={skill}
                      style={pageStyles.skill}
                    >
                      {skill}
                    </span>
                  ))}
                </div>

                <div style={{ marginTop: "15px" }}>
                  <strong>
                    Resume Match: {job.matchPercentage}%
                  </strong>

                  <div style={pageStyles.progressTrack}>
                    <div
                      style={{
                        ...pageStyles.progressFill,
                        width: `${job.matchPercentage}%`
                      }}
                    />
                  </div>
                </div>

                <div style={pageStyles.cardBottom}>
                  <span style={pageStyles.sampleLabel}>
                    {job.companyName}
                  </span>

                  <a
                    href={job.jobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={pageStyles.applyLink}
                  >
                    View & Apply
                    <ArrowUpRight size={16} />
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}

        {!loading && !error && filteredJobs.length === 0 && (
          <div style={pageStyles.empty}>
            <Search size={38} color="#8b91a3" />

            <h3>No saved vacancies available</h3>

            <p>
              No matching vacancies are currently saved in the
              database. Visit the official company career portals
              above to explore current openings.
            </p>

            <button
              type="button"
              style={pageStyles.resetButton}
              onClick={() => {
                setSearchTerm("");
                setLocation("All Locations");
                setJobType("All Types");
              }}
            >
              Clear Filters
            </button>
          </div>
        )}
      </section>

      <footer className="footer">
        © 2026 Universal AI Job Agent. All rights reserved.
      </footer>
    </main>
  );
}

// ======================================
// MY RESUME PAGE
// ======================================

function MyResume() {
  const user = getCurrentUser();
  const userId = user?.userId;

  const [selectedFile, setSelectedFile] = useState(null);
  const [resumes, setResumes] = useState([]);

  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [analyzingId, setAnalyzingId] = useState(null);

  const [analysis, setAnalysis] = useState({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // LOAD RESUMES

  const loadResumes = useCallback(async () => {
    if (!userId) {
      setError("Please log in again.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/api/resumes/user/${userId}`
      );

      setResumes(
        Array.isArray(response.data)
          ? response.data
          : []
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load your resumes."
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadResumes();
  }, [loadResumes]);

  // SELECT FILE

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    setMessage("");
    setError("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!/\.(pdf|docx)$/i.test(file.name)) {
      setError("Please select a PDF or DOCX file.");
      setSelectedFile(null);
      event.target.value = "";
      return;
    }

    if (file.size > 15 * 1024 * 1024) {
      setError("File size must not exceed 15 MB.");
      setSelectedFile(null);
      event.target.value = "";
      return;
    }

    setSelectedFile(file);
  };

  // UPLOAD RESUME

  const handleUpload = async (event) => {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!selectedFile || !userId) {
      setError(
        selectedFile
          ? "Please log in again."
          : "Please select a resume first."
      );
      return;
    }

    const formData = new FormData();

    formData.append("userId", String(userId));
    formData.append("file", selectedFile);

    try {
      setUploading(true);

      const response = await api.post(
        "/api/resumes/upload",
        formData
      );

      setMessage(
        response.data.message ||
        "Resume uploaded successfully."
      );

      setSelectedFile(null);
      event.target.reset();

      await loadResumes();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Resume upload failed."
      );
    } finally {
      setUploading(false);
    }
  };

  // VIEW RESUME

  const handleViewResume = async (resume) => {
    if (!userId || !resume?.resumeId) {
      setError("Resume information is missing.");
      return;
    }

    const newTab = window.open("about:blank", "_blank");

    if (!newTab) {
      setError("Please allow pop-ups to view your resume.");
      return;
    }

    try {
      const response = await api.get(
        `/api/resumes/${userId}/${resume.resumeId}/view`,
        { responseType: "blob" }
      );

      const blob = new Blob(
        [response.data],
        {
          type:
            response.headers["content-type"] ||
            resume.contentType ||
            "application/octet-stream"
        }
      );

      const blobUrl = window.URL.createObjectURL(blob);

      newTab.location.href = blobUrl;

      setTimeout(() => {
        window.URL.revokeObjectURL(blobUrl);
      }, 60000);
    } catch (err) {
      newTab.close();

      setError(
        err.response?.data?.message ||
        "Unable to view this resume."
      );
    }
  };

  // DOWNLOAD RESUME

  const handleDownloadResume = async (resume) => {
    if (!userId || !resume?.resumeId) {
      setError("Resume information is missing.");
      return;
    }

    try {
      setError("");
      setDownloadingId(resume.resumeId);

      const response = await api.get(
        `/api/resumes/${userId}/${resume.resumeId}/download`,
        { responseType: "blob" }
      );

      const contentType =
        response.headers["content-type"] ||
        resume.contentType ||
        "application/octet-stream";

      if (contentType.includes("application/json")) {
        throw new Error("The backend did not return the resume file.");
      }

      const blob = new Blob(
        [response.data],
        { type: contentType }
      );

      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = blobUrl;
      link.download = resume.fileName || "resume";

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => {
        window.URL.revokeObjectURL(blobUrl);
      }, 1000);
    } catch (err) {
      setError(
        err.message ||
        err.response?.data?.message ||
        "Unable to download this resume."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  // ANALYZE RESUME

  const handleAnalyzeResume = async (resume) => {
    if (!userId || !resume?.resumeId) {
      setError("Resume information is missing.");
      return;
    }

    try {
      setError("");
      setMessage("");
      setAnalyzingId(resume.resumeId);

      const response = await api.get(
        `/api/resumes/${userId}/${resume.resumeId}/analyze`
      );

      if (
        response.data?.status !== "success" ||
        !response.data?.analysis
      ) {
        throw new Error(
          response.data?.message ||
          "Resume analysis returned an invalid response."
        );
      }

      setAnalysis((previous) => ({
        ...previous,
        [resume.resumeId]: response.data.analysis
      }));

      setMessage("Resume analyzed successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to analyze this resume."
      );
    } finally {
      setAnalyzingId(null);
    }
  };

  return (
    <main className="main-content">
      <header className="topbar">
        <div>
          <p className="breadcrumb">Pages / My Resume</p>
          <h2>My Resume</h2>
        </div>

        <div className="topbar-right">
          <div className="topbar-user">
            <UserCircle size={32} />
            <span>{user?.fullName || "Job Seeker"}</span>
          </div>
        </div>
      </header>

      <section className="resume-page">
        <div className="resume-heading">
          <p className="resume-eyebrow">
            RESUME MANAGEMENT
          </p>

          <h1>Manage Your Resume</h1>

          <p>
            Upload your resume, discover your skills and
            analyze your resume strength.
          </p>
        </div>

        {/* UPLOAD */}

        <div className="resume-upload-card">
          <h2>Upload Your Resume</h2>

          <p>
            Select your latest resume in PDF or DOCX format.
          </p>

          <form onSubmit={handleUpload}>
            <input
              type="file"
              accept=".pdf,.docx"
              onChange={handleFileChange}
              disabled={uploading}
            />

            <p className="resume-help">
              Supported formats: PDF and DOCX.
              Maximum size: 15 MB.
            </p>

            {selectedFile && (
              <p>Selected: {selectedFile.name}</p>
            )}

            <button
              type="submit"
              disabled={uploading || !selectedFile}
            >
              {uploading ? "Uploading..." : "Upload Resume"}
            </button>
          </form>

          {message && (
            <p className="resume-success">{message}</p>
          )}

          {error && (
            <p className="resume-error">{error}</p>
          )}
        </div>

        {/* RESUME LIST */}

        <div className="uploaded-resumes">
          <div className="uploaded-heading">
            <div>
              <h2>Uploaded Resumes</h2>
              <p>Your previously uploaded resumes</p>
            </div>

            <span>{resumes.length} Resume(s)</span>
          </div>

          {loading && <p>Loading your resumes...</p>}

          {!loading && resumes.length === 0 && (
            <p>No resumes uploaded yet. Upload your first resume.</p>
          )}

          <div className="resume-list">
            {resumes.map((resume) => {
              const result = analysis[resume.resumeId];

              const detectedSkills = extractSkills(resume.skills);
              const analyzedSkills = extractSkills(result?.skills);

              return (
                <article
                  className="resume-card"
                  key={resume.resumeId}
                >
                  <div className="resume-card-header">
                    <FileText size={28} />

                    <div>
                      <h3>{resume.fileName}</h3>

                      <p>
                        Uploaded:{" "}
                        {resume.uploadedAt
                          ? new Date(
                              resume.uploadedAt
                            ).toLocaleString()
                          : "Date unavailable"}
                      </p>
                    </div>
                  </div>

                  <div className="resume-skills">
                    <h4>Detected Skills</h4>

                    <div className="resume-skill-tags">
                      {detectedSkills.length > 0 ? (
                        detectedSkills.map((skill) => (
                          <span key={skill}>{skill}</span>
                        ))
                      ) : (
                        <p>No skills detected yet.</p>
                      )}
                    </div>
                  </div>

                  <div className="actionButtons">
                    <button
                      type="button"
                      className="viewButton"
                      onClick={() => handleViewResume(resume)}
                    >
                      <FileText size={16} />
                      View Resume
                    </button>

                    <button
                      type="button"
                      className="downloadButton"
                      onClick={() => handleDownloadResume(resume)}
                      disabled={downloadingId === resume.resumeId}
                    >
                      <ArrowUpRight size={16} />

                      {downloadingId === resume.resumeId
                        ? "Downloading..."
                        : "Download"}
                    </button>
                  </div>

                  <div className="resume-analysis-action">
                    <button
                      type="button"
                      onClick={() => handleAnalyzeResume(resume)}
                      disabled={analyzingId === resume.resumeId}
                    >
                      {analyzingId === resume.resumeId
                        ? "Analyzing Resume..."
                        : result
                          ? "Analyze Again"
                          : "Analyze Resume"}
                    </button>
                  </div>

                  {result && (
                    <div className="analysis-results">
                      <h3>Resume Analysis Results</h3>

                      <div className="analysis-stat-grid">
                        <div>
                          <p>Resume Score</p>
                          <h2>{result.score ?? 0}%</h2>
                        </div>

                        <div>
                          <p>Rating</p>
                          <h2>{result.rating || "Not available"}</h2>
                        </div>

                        <div>
                          <p>Total Skills</p>
                          <h2>
                            {result.totalSkills ??
                              analyzedSkills.length}
                          </h2>
                        </div>
                      </div>

                      <div className="analysis-progress">
                        <strong>
                          Resume Strength: {result.score ?? 0}%
                        </strong>

                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${Math.max(
                                0,
                                Math.min(
                                  100,
                                  Number(result.score) || 0
                                )
                              )}%`
                            }}
                          />
                        </div>
                      </div>

                      <h4>Skills Identified by Analysis</h4>

                      <div className="resume-skill-tags">
                        {analyzedSkills.length > 0 ? (
                          analyzedSkills.map((skill) => (
                            <span key={skill}>{skill}</span>
                          ))
                        ) : (
                          <p>No skills identified.</p>
                        )}
                      </div>

                      <div className="suggestions-box">
                        <h4>Improvement Suggestions</h4>

                        {Array.isArray(result.suggestions) &&
                        result.suggestions.length > 0 ? (
                          <ul>
                            {result.suggestions.map(
                              (suggestion, index) => (
                                <li key={index}>{suggestion}</li>
                              )
                            )}
                          </ul>
                        ) : (
                          <p>No suggestions available.</p>
                        )}
                      </div>

                      <p>
                        Analysis Type:{" "}
                        {result.analysisType || "Resume Analysis"}
                      </p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="footer">
        © 2026 Universal AI Job Agent. All rights reserved.
      </footer>
    </main>
  );
}

// ======================================
// COMING SOON PAGE
// ======================================

function ComingSoon({ title, description, icon: Icon }) {
  return (
    <main className="main-content">
      <header className="topbar">
        <div>
          <p className="breadcrumb">Pages / {title}</p>
          <h2>{title}</h2>
        </div>

        <div className="topbar-right">
          <div className="topbar-user">
            <UserCircle size={32} />
            <span>
              {getCurrentUser()?.fullName || "Job Seeker"}
            </span>
          </div>
        </div>
      </header>

      <section style={pageStyles.comingSoon}>
        <div style={pageStyles.comingSoonIcon}>
          <Icon size={42} />
        </div>

        <h1>{title}</h1>

        <p>{description}</p>

        <span style={pageStyles.comingSoonLabel}>
          Feature coming soon
        </span>
      </section>

      <footer className="footer">
        © 2026 Universal AI Job Agent. All rights reserved.
      </footer>
    </main>
  );
}

// ======================================
// PAGE STYLES
// ======================================

const pageStyles = {
  container: {
    padding: "30px",
    maxWidth: "1400px",
    margin: "0 auto"
  },

  heading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    marginBottom: "25px"
  },

  eyebrow: {
    color: "#6558d3",
    fontSize: "12px",
    fontWeight: "700",
    letterSpacing: "1px",
    marginBottom: "10px"
  },

  title: {
    fontSize: "30px",
    fontWeight: "700",
    color: "#20243a",
    margin: "0 0 8px"
  },

  subtitle: {
    color: "#737b90",
    fontSize: "14px"
  },

  headingIcon: {
    background: "#eeebff",
    color: "#6558d3",
    padding: "18px",
    borderRadius: "15px"
  },

  notice: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "15px",
    borderRadius: "10px",
    background: "#f0efff",
    color: "#5145a8",
    fontSize: "13px",
    marginBottom: "22px"
  },

  portalGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: "18px",
    marginBottom: "35px"
  },

  searchPanel: {
    padding: "20px",
    background: "#ffffff",
    border: "1px solid #e9eaf0",
    borderRadius: "14px",
    marginBottom: "28px"
  },

  searchBox: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    border: "1px solid #e2e4ec",
    borderRadius: "9px",
    padding: "12px 15px"
  },

  searchInput: {
    width: "100%",
    border: "none",
    outline: "none",
    fontSize: "14px",
    background: "transparent",
    color: "#20243a"
  },

  filters: {
    display: "flex",
    gap: "15px",
    flexWrap: "wrap",
    marginTop: "15px"
  },

  filterBox: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    border: "1px solid #e2e4ec",
    borderRadius: "9px",
    padding: "10px 13px",
    flex: "1",
    minWidth: "180px"
  },

  select: {
    border: "none",
    outline: "none",
    background: "transparent",
    width: "100%",
    fontSize: "13px",
    color: "#34394c"
  },

  resultsHeading: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "18px"
  },

  jobGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "18px"
  },

  jobCard: {
    background: "#ffffff",
    border: "1px solid #e9eaf0",
    borderRadius: "13px",
    padding: "20px",
    boxShadow: "0 3px 12px rgba(30,35,70,0.03)"
  },

  cardTop: {
    display: "flex",
    alignItems: "center",
    gap: "13px",
    marginBottom: "18px"
  },

  companyLogo: {
    width: "45px",
    height: "45px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "11px",
    background: "#eeebff",
    color: "#6558d3",
    fontSize: "20px",
    fontWeight: "700"
  },

  jobTitle: {
    fontSize: "16px",
    color: "#252a40",
    marginBottom: "5px"
  },

  companyName: {
    fontSize: "13px",
    color: "#737b90"
  },

  jobMeta: {
    display: "flex",
    gap: "15px",
    flexWrap: "wrap",
    color: "#737b90",
    fontSize: "12px",
    marginBottom: "15px"
  },

  description: {
    color: "#656d81",
    fontSize: "13px",
    lineHeight: "1.6",
    minHeight: "50px",
    marginBottom: "15px"
  },

  skills: {
    display: "flex",
    flexWrap: "wrap",
    gap: "7px",
    marginBottom: "18px"
  },

  skill: {
    padding: "6px 9px",
    background: "#f1f2f8",
    color: "#525b75",
    borderRadius: "6px",
    fontSize: "11px"
  },

  progressTrack: {
    height: "8px",
    background: "#e8eaf0",
    borderRadius: "10px",
    marginTop: "7px",
    overflow: "hidden"
  },

  progressFill: {
    height: "100%",
    background: "#16a37b",
    borderRadius: "10px",
    transition: "width 0.3s ease"
  },

  cardBottom: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "10px",
    borderTop: "1px solid #eceef3",
    paddingTop: "15px"
  },

  sampleLabel: {
    color: "#888fa0",
    fontSize: "11px"
  },

  applyLink: {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    color: "#6558d3",
    textDecoration: "none",
    fontWeight: "600",
    fontSize: "12px"
  },

  empty: {
    textAlign: "center",
    padding: "45px 20px",
    background: "#ffffff",
    borderRadius: "13px",
    border: "1px solid #e9eaf0"
  },

  resetButton: {
    marginTop: "15px",
    padding: "10px 18px",
    background: "#6558d3",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
  },

  comingSoon: {
    margin: "35px",
    padding: "70px 20px",
    textAlign: "center",
    background: "#ffffff",
    border: "1px solid #e9eaf0",
    borderRadius: "15px"
  },

  comingSoonIcon: {
    display: "inline-flex",
    padding: "20px",
    borderRadius: "15px",
    background: "#eeebff",
    color: "#6558d3",
    marginBottom: "20px"
  },

  comingSoonLabel: {
    display: "inline-block",
    marginTop: "20px",
    padding: "8px 14px",
    borderRadius: "20px",
    background: "#f1efff",
    color: "#6558d3",
    fontSize: "12px",
    fontWeight: "600"
  }
};

// ======================================
// MAIN APPLICATION
// ======================================

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route
          path="/login"
          element={
            getCurrentUser()
              ? <Navigate to="/dashboard" replace />
              : <Login />
          }
        />

        <Route
          path="/register"
          element={<Register />}
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Dashboard />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/jobs"
          element={
            <ProtectedRoute>
              <AppLayout>
                <FindJobs />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/resume"
          element={
            <ProtectedRoute>
              <AppLayout>
                <MyResume />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/applications"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Applications />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
  path="/settings"
  element={
    <ProtectedRoute>
      <AppLayout>
        <SettingsPage />
      </AppLayout>
    </ProtectedRoute>
  }
/>

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
