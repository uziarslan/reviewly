const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

/**
 * Wrapper around fetch that includes credentials and handles JSON.
 */
async function apiFetch(endpoint, options = {}) {
  const token = localStorage.getItem("reviewly_token");

  const config = {
    ...options,
    credentials: "include",
    headers: {
      // Don't set Content-Type for FormData — the browser sets it with the boundary.
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  };

  if (options.body instanceof FormData) {
    config.body = options.body;
  } else if (options.body && typeof options.body === "object") {
    config.body = JSON.stringify(options.body);
  }

  const res = await fetch(`${API_BASE}${endpoint}`, config);
  const data = await res.json();

  if (!res.ok) {
    const err = new Error(data.message || "API request failed");
    err.status = res.status;
    err.apiResponse = data;
    throw err;
  }

  return data;
}

// ── Auth ──
export const authAPI = {
  googleLogin: (token) =>
    apiFetch("/auth/google-login", { method: "POST", body: { token } }),
  googleCodeLogin: (code) =>
    apiFetch("/auth/google-code-login", { method: "POST", body: { code } }),
  getMe: () => apiFetch("/auth/me"),
  updateMe: (data) =>
    apiFetch("/auth/me", { method: "PUT", body: data }),
  logout: () => apiFetch("/auth/logout", { method: "POST" }),
};

// ── Reviewers ──
export const reviewerAPI = {
  getAll: (page = 1, limit = 50) =>
    apiFetch(`/reviewers?page=${page}&limit=${limit}`),
  getById: (id) => apiFetch(`/reviewers/${id}`),
  getBySlug: (slug) => apiFetch(`/reviewers/slug/${slug}`),
};

// ── Library (bookmarks) ──
export const libraryAPI = {
  get: () => apiFetch("/library"),
  add: (reviewerId) =>
    apiFetch(`/library/${reviewerId}`, { method: "POST" }),
  remove: (reviewerId) =>
    apiFetch(`/library/${reviewerId}`, { method: "DELETE" }),
};

// ── Exams ──
export const examAPI = {
  start: (reviewerId, restart = false) =>
    apiFetch(`/exams/${reviewerId}/start`, { method: "POST", body: restart ? { restart: true } : undefined }),
  saveAnswer: (attemptId, questionIndex, selectedAnswer) =>
    apiFetch(`/exams/attempts/${attemptId}/answer`, {
      method: "PUT",
      body: { questionIndex, selectedAnswer },
    }),
  pause: (attemptId, remainingSeconds, currentIndex) =>
    apiFetch(`/exams/attempts/${attemptId}/pause`, {
      method: "PUT",
      body: { remainingSeconds, currentIndex },
    }),
  submit: (attemptId, remainingSeconds) =>
    apiFetch(`/exams/attempts/${attemptId}/submit`, {
      method: "POST",
      body: remainingSeconds != null ? { remainingSeconds } : undefined,
    }),
  getResult: (attemptId) =>
    apiFetch(`/exams/attempts/${attemptId}`),
  getReview: (attemptId) =>
    apiFetch(`/exams/attempts/${attemptId}/review`),
  getUserHistory: (page = 1, limit = 20) =>
    apiFetch(`/exams/attempts/user/history?page=${page}&limit=${limit}`),
  getReviewerProgress: (reviewerId) =>
    apiFetch(`/exams/attempts/user/progress/${reviewerId}`),
  generateShareLink: (attemptId) =>
    apiFetch(`/exams/attempts/${attemptId}/share`, { method: "POST" }),
  uploadShareImage: (attemptId, imageDataUrl) =>
    apiFetch(`/exams/attempts/${attemptId}/share-image`, {
      method: "POST",
      body: { imageData: imageDataUrl },
    }),
};

// ── Shared results (public, no auth) ──
export const sharedAPI = {
  getResult: (shareToken) =>
    fetch(`${API_BASE}/exams/shared/${encodeURIComponent(shareToken)}`)
      .then((r) => r.json()),
};

// ── Trial Assessment ──
export const trialAPI = {
  getStatus: () => apiFetch("/trial-assessment/status"),
  getReviewers: () => apiFetch("/trial-assessment/reviewers"),
  skip: (examType) =>
    apiFetch("/trial-assessment/skip", {
      method: "POST",
      body: examType ? { examType } : undefined,
    }),
  start: (reviewerId, retake = false, examType) => {
    const body = {};
    if (retake) body.retake = true;
    if (examType) body.examType = examType;
    return apiFetch(`/trial-assessment/${reviewerId}/start`, {
      method: "POST",
      body: Object.keys(body).length ? body : undefined,
    });
  },
  saveAnswer: (attemptId, questionIndex, selectedAnswer) =>
    apiFetch(`/trial-assessment/attempts/${attemptId}/answer`, {
      method: "PUT",
      body: { questionIndex, selectedAnswer },
    }),
  pause: (attemptId, remainingSeconds, currentIndex) =>
    apiFetch(`/trial-assessment/attempts/${attemptId}/pause`, {
      method: "PUT",
      body: { remainingSeconds, currentIndex },
    }),
  submit: (attemptId, remainingSeconds) =>
    apiFetch(`/trial-assessment/attempts/${attemptId}/submit`, {
      method: "POST",
      body: remainingSeconds != null ? { remainingSeconds } : undefined,
    }),
  abandon: (attemptId) =>
    apiFetch(`/trial-assessment/attempts/${attemptId}/abandon`, { method: "POST" }),
  getResult: (attemptId) =>
    apiFetch(`/trial-assessment/attempts/${attemptId}/result`),
};

// ── Announcement entries ──
export const announcementEntriesAPI = {
  list: () => apiFetch("/whats-new"),
  getUnread: () => apiFetch("/whats-new/unread"),
  markSeen: () => apiFetch("/whats-new/seen", { method: "POST" }),
};

// ── Support ──
export const supportAPI = {
  submitContact: (data) =>
    apiFetch("/support/contact", { method: "POST", body: data }),
  submitHelp: (data) =>
    apiFetch("/support/help", { method: "POST", body: data }),
  submitReport: (data) =>
    apiFetch("/support/report", { method: "POST", body: data }),
};

// ── Payments (manual GCash upgrade flow) ──
export const paymentsAPI = {
  /**
   * Submit a GCash payment confirmation. The proof image (if any) is sent as
   * a multipart file upload — multer+CloudinaryStorage on the server handles
   * the Cloudinary upload and returns the secure URL for storage.
   * Public endpoint; works pre-login.
   */
  submitUpgrade: ({ email, gcashRef, gcashName, proof }) => {
    const formData = new FormData();
    formData.append("email", email);
    formData.append("gcashRef", gcashRef);
    formData.append("gcashName", gcashName);
    if (proof) formData.append("proofImage", proof);
    return apiFetch("/payments/upgrade", { method: "POST", body: formData });
  },
};

// ── Dashboard ──
export const dashboardAPI = {
  get: () => apiFetch("/dashboard"),
  generateSprint: () => apiFetch("/dashboard/sprint/generate", { method: "POST" }),
  abandonSprint: () => apiFetch("/dashboard/sprint", { method: "DELETE" }),
  startTask: (taskId) =>
    apiFetch(`/dashboard/sprint/tasks/${taskId}/start`, { method: "POST" }),
  saveTaskAnswer: (taskId, questionIndex, selectedAnswer) =>
    apiFetch(`/dashboard/sprint/tasks/${taskId}/answer`, {
      method: "PUT",
      body: { questionIndex, selectedAnswer },
    }),
  submitTask: (taskId, answers) =>
    apiFetch(`/dashboard/sprint/tasks/${taskId}/submit`, {
      method: "POST",
      body: { answers },
    }),
  getTaskReview: (taskId) =>
    apiFetch(`/dashboard/sprint/tasks/${taskId}/review`),
};

/* ── Announcement banner (public) ───────────── */
export const announcementAPI = {
  get: () => apiFetch("/settings/announcement"),
};
