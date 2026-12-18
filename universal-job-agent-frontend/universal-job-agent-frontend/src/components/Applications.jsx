
import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../services/api";
import "./Applications.css";

const STATUSES = [
  "Applied",
  "Under Review",
  "Interview",
  "Selected",
  "Rejected"
];

const EMPTY_FORM = {
  companyName: "",
  jobTitle: "",
  jobLocation: "",
  jobType: "",
  jobUrl: "",
  appliedDate: new Date().toISOString().split("T")[0],
  status: "Applied",
  notes: ""
};

const normalizeStatus = (status) =>
  (status || "Applied").trim().toLowerCase();

function Applications() {
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [showForm, setShowForm] = useState(false);

  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  }, []);

  const userId = user.userId;

  // LOAD ALL APPLICATIONS FROM BACKEND
  const loadApplications = useCallback(async () => {
    if (!userId) {
      setError("Your user session was not found. Please log in again.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.get(
        `/api/applications/user/${userId}`
      );

      const latestApplications = Array.isArray(response.data)
        ? response.data
        : [];

      console.log(
        "All applications received from backend:",
        latestApplications
      );

      setApplications(latestApplications);

    } catch (err) {
      console.error("Load applications error:", err);

      setError(
        err.response?.data?.message ||
        (typeof err.response?.data === "string"
          ? err.response.data
          : `Unable to load applications. Server returned ${
              err.response?.status || "no response"
            }.`)
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  // REFRESH: CLEAR FILTERS AND FETCH ALL APPLICATIONS
  const handleRefresh = async () => {
    // Reset search and status filters
    setSearch("");
    setFilterStatus("All");

    // Fetch the complete application list
    await loadApplications();
  };

  // CLEAR FILTERS WITHOUT API REQUEST
  const clearFilters = () => {
    setSearch("");
    setFilterStatus("All");
  };

  // FORM INPUT CHANGE
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // OPEN ADD FORM
  const openAddForm = () => {
    setEditingId(null);

    setForm({
      ...EMPTY_FORM,
      appliedDate: new Date().toISOString().split("T")[0]
    });

    setShowForm(true);
  };

  // OPEN EDIT FORM
  const openEditForm = (application) => {
    setEditingId(application.applicationId);

    setForm({
      companyName: application.companyName || "",
      jobTitle: application.jobTitle || "",
      jobLocation: application.jobLocation || "",
      jobType: application.jobType || "",
      jobUrl: application.jobUrl || "",
      appliedDate: application.appliedDate || "",
      status: application.status || "Applied",
      notes: application.notes || ""
    });

    setShowForm(true);
  };

  // CLOSE FORM
  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);

    setForm({
      ...EMPTY_FORM,
      appliedDate: new Date().toISOString().split("T")[0]
    });
  };

  // ADD OR UPDATE APPLICATION
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!userId) {
      alert("Please log in again.");
      return;
    }

    if (!form.companyName.trim() || !form.jobTitle.trim()) {
      alert("Please enter the company name and job title.");
      return;
    }

    const payload = {
      companyName: form.companyName.trim(),
      jobTitle: form.jobTitle.trim(),
      jobLocation: form.jobLocation.trim(),
      jobType: form.jobType.trim(),
      jobUrl: form.jobUrl.trim(),
      appliedDate: form.appliedDate || null,
      status: form.status,
      notes: form.notes.trim()
    };

    try {
      setSaving(true);
      setError("");

      if (editingId !== null) {
        await api.put(
          `/api/applications/user/${userId}/${editingId}`,
          payload
        );
      } else {
        await api.post(
          `/api/applications/user/${userId}`,
          payload
        );
      }

      setShowForm(false);
      setEditingId(null);

      setForm({
        ...EMPTY_FORM,
        appliedDate: new Date().toISOString().split("T")[0]
      });

      await loadApplications();

    } catch (err) {
      console.error("Save application error:", err);

      alert(
        err.response?.data?.message ||
        (typeof err.response?.data === "string"
          ? err.response.data
          : "Unable to save application. Check that the backend is running.")
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE APPLICATION
  const handleDelete = async (applicationId) => {
    if (!userId) {
      alert("Please log in again.");
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to delete this application?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(applicationId);

      await api.delete(
        `/api/applications/user/${userId}/${applicationId}`
      );

      setApplications((previous) =>
        previous.filter(
          (application) =>
            application.applicationId !== applicationId
        )
      );

    } catch (err) {
      console.error("Delete application error:", err);

      alert(
        err.response?.data?.message ||
        "Unable to delete application."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // CHANGE APPLICATION STATUS
  const handleStatusChange = async (application, newStatus) => {
    if (!userId) {
      alert("Please log in again.");
      return;
    }

    const applicationId = application.applicationId;

    const payload = {
      companyName: application.companyName || "",
      jobTitle: application.jobTitle || "",
      jobLocation: application.jobLocation || "",
      jobType: application.jobType || "",
      jobUrl: application.jobUrl || "",
      appliedDate: application.appliedDate || null,
      status: newStatus,
      notes: application.notes || ""
    };

    try {
      setUpdatingStatusId(applicationId);

      await api.put(
        `/api/applications/user/${userId}/${applicationId}`,
        payload
      );

      setApplications((previous) =>
        previous.map((item) =>
          item.applicationId === applicationId
            ? { ...item, status: newStatus }
            : item
        )
      );

    } catch (err) {
      console.error("Update status error:", err);

      alert(
        err.response?.data?.message ||
        "Unable to update application status."
      );
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // APPLICATION STATISTICS
  const countStatus = (status) =>
    applications.filter(
      (application) =>
        normalizeStatus(application.status) ===
        normalizeStatus(status)
    ).length;

  const totalApplications = applications.length;
  const appliedCount = countStatus("Applied");
  const underReviewCount = countStatus("Under Review");
  const interviewCount = countStatus("Interview");
  const selectedCount = countStatus("Selected");
  const rejectedCount = countStatus("Rejected");

  // SEARCH AND FILTER APPLICATIONS
  const filteredApplications = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return applications.filter((application) => {
      const companyName =
        (application.companyName || "").toLowerCase();

      const jobTitle =
        (application.jobTitle || "").toLowerCase();

      const jobLocation =
        (application.jobLocation || "").toLowerCase();

      const matchesSearch =
        companyName.includes(searchText) ||
        jobTitle.includes(searchText) ||
        jobLocation.includes(searchText);

      const matchesStatus =
        filterStatus === "All" ||
        normalizeStatus(application.status) ===
          normalizeStatus(filterStatus);

      return matchesSearch && matchesStatus;
    });
  }, [applications, search, filterStatus]);

  // STATUS CSS CLASS
  const getStatusClass = (status) =>
    normalizeStatus(status).replace(/\s+/g, "-");

  return (
    <div className="applications-page">

      {/* PAGE HEADER */}
      <div className="applications-header">
        <div>
          <h1>My Applications</h1>
          <p>
            Track and manage all your job applications in one place.
          </p>
        </div>

        <button
          type="button"
          className="application-primary-btn"
          onClick={openAddForm}
        >
          + Add Application
        </button>
      </div>

      {/* APPLICATION STATISTICS */}
      <div className="application-stats">

        <div className="application-stat-card">
          <span>Total Applications</span>
          <strong>{loading ? "..." : totalApplications}</strong>
        </div>

        <div className="application-stat-card">
          <span>Applied</span>
          <strong>{loading ? "..." : appliedCount}</strong>
        </div>

        <div className="application-stat-card">
          <span>Under Review</span>
          <strong>{loading ? "..." : underReviewCount}</strong>
        </div>

        <div className="application-stat-card">
          <span>Interviews</span>
          <strong>{loading ? "..." : interviewCount}</strong>
        </div>

        <div className="application-stat-card">
          <span>Selected</span>
          <strong>{loading ? "..." : selectedCount}</strong>
        </div>

        <div className="application-stat-card">
          <span>Rejected</span>
          <strong>{loading ? "..." : rejectedCount}</strong>
        </div>

      </div>

      {/* SEARCH AND FILTER TOOLBAR */}
      <div className="application-toolbar">

        <input
          type="text"
          placeholder="Search company, job title or location..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={filterStatus}
          onChange={(event) => setFilterStatus(event.target.value)}
        >
          <option value="All">All Statuses</option>

          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

        {/* REFRESH ALL APPLICATIONS */}
        <button
          type="button"
          className="application-refresh-btn"
          onClick={handleRefresh}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>

        {/* CLEAR FILTERS */}
        <button
          type="button"
          className="application-refresh-btn"
          onClick={clearFilters}
          disabled={!search && filterStatus === "All"}
        >
          Clear Filters
        </button>

      </div>

      {/* MATCHING APPLICATION COUNT */}
      {!loading && !error && (
        <p style={{ margin: "12px 0", color: "#666" }}>
          Showing {filteredApplications.length} of {applications.length} applications
        </p>
      )}

      {/* ERROR MESSAGE */}
      {error && (
        <div className="application-error">
          <span>{String(error)}</span>

          <button
            type="button"
            onClick={handleRefresh}
          >
            Try Again
          </button>
        </div>
      )}

      {/* LOADING */}
      {loading ? (
        <div className="application-message">
          Loading applications...
        </div>

      ) : filteredApplications.length === 0 ? (

        <div className="application-empty">

          <div className="application-empty-icon">
            📋
          </div>

          <h2>
            {applications.length === 0
              ? "No applications yet"
              : "No matching applications"}
          </h2>

          <p>
            {applications.length === 0
              ? "Add your first job application to start tracking your progress."
              : "Try changing your search or status filter."}
          </p>

          {applications.length === 0 ? (
            <button
              type="button"
              className="application-primary-btn"
              onClick={openAddForm}
            >
              + Add Your First Application
            </button>
          ) : (
            <button
              type="button"
              className="application-primary-btn"
              onClick={clearFilters}
            >
              Clear Filters
            </button>
          )}

        </div>

      ) : (

        /* APPLICATION LIST */
        <div className="application-list">

          {filteredApplications.map((application) => (

            <div
              className="application-card"
              key={application.applicationId}
            >

              <div className="application-card-top">

                <div className="application-company-icon">
                  {(application.companyName || "C")
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div className="application-card-title">
                  <h2>{application.jobTitle}</h2>
                  <p>{application.companyName}</p>
                </div>

                <span
                  className={`application-status ${getStatusClass(
                    application.status
                  )}`}
                >
                  {application.status || "Applied"}
                </span>

              </div>

              <div className="application-details">

                {application.jobLocation && (
                  <span>
                    📍 {application.jobLocation}
                  </span>
                )}

                {application.jobType && (
                  <span>
                    💼 {application.jobType}
                  </span>
                )}

                {application.appliedDate && (
                  <span>
                    📅 Applied: {application.appliedDate}
                  </span>
                )}

              </div>

              {application.notes && (
                <p className="application-notes">
                  {application.notes}
                </p>
              )}

              <div className="application-card-actions">

                <label>
                  Status:

                  <select
                    value={application.status || "Applied"}
                    disabled={
                      updatingStatusId === application.applicationId
                    }
                    onChange={(event) =>
                      handleStatusChange(
                        application,
                        event.target.value
                      )
                    }
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>

                  {updatingStatusId === application.applicationId && (
                    <span>Updating...</span>
                  )}
                </label>

                {application.jobUrl && (
                  <a
                    href={application.jobUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="application-link-btn"
                  >
                    View Job
                  </a>
                )}

                <button
                  type="button"
                  className="application-edit-btn"
                  onClick={() => openEditForm(application)}
                >
                  Edit
                </button>

                <button
                  type="button"
                  className="application-delete-btn"
                  onClick={() =>
                    handleDelete(application.applicationId)
                  }
                  disabled={
                    deletingId === application.applicationId
                  }
                >
                  {deletingId === application.applicationId
                    ? "Deleting..."
                    : "Delete"}
                </button>

              </div>

            </div>

          ))}

        </div>
      )}

      {/* ADD / EDIT APPLICATION MODAL */}
      {showForm && (

        <div
          className="application-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >

          <div className="application-modal">

            <div className="application-modal-header">

              <div>
                <h2>
                  {editingId !== null
                    ? "Edit Application"
                    : "Add New Application"}
                </h2>

                <p>
                  Enter the details of your job application.
                </p>
              </div>

              <button
                type="button"
                className="application-close-btn"
                onClick={closeForm}
                disabled={saving}
              >
                ×
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              <div className="application-form-grid">

                <div className="application-form-group">
                  <label>Company Name *</label>

                  <input
                    name="companyName"
                    value={form.companyName}
                    onChange={handleChange}
                    placeholder="e.g. Infosys"
                    required
                  />
                </div>

                <div className="application-form-group">
                  <label>Job Title *</label>

                  <input
                    name="jobTitle"
                    value={form.jobTitle}
                    onChange={handleChange}
                    placeholder="e.g. Software Developer"
                    required
                  />
                </div>

                <div className="application-form-group">
                  <label>Location</label>

                  <input
                    name="jobLocation"
                    value={form.jobLocation}
                    onChange={handleChange}
                    placeholder="e.g. Bengaluru"
                  />
                </div>

                <div className="application-form-group">
                  <label>Job Type</label>

                  <select
                    name="jobType"
                    value={form.jobType}
                    onChange={handleChange}
                  >
                    <option value="">Select job type</option>
                    <option value="Full Time">Full Time</option>
                    <option value="Part Time">Part Time</option>
                    <option value="Internship">Internship</option>
                    <option value="Contract">Contract</option>
                    <option value="Remote">Remote</option>
                  </select>
                </div>

                <div className="application-form-group">
                  <label>Applied Date</label>

                  <input
                    type="date"
                    name="appliedDate"
                    value={form.appliedDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="application-form-group">
                  <label>Application Status</label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    {STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="application-form-group application-full-width">
                  <label>Job URL</label>

                  <input
                    type="url"
                    name="jobUrl"
                    value={form.jobUrl}
                    onChange={handleChange}
                    placeholder="https://company.com/careers/job"
                  />
                </div>

                <div className="application-form-group application-full-width">
                  <label>Notes</label>

                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={handleChange}
                    placeholder="Add interview details, follow-up dates or other notes..."
                    rows="4"
                  />
                </div>

              </div>

              <div className="application-form-actions">

                <button
                  type="button"
                  className="application-cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="application-primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                      ? "Update Application"
                      : "Save Application"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default Applications;
