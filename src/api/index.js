const BASE = "/api/v1";

class ApiError extends Error {
  constructor(status, body) {
    const message = body?.message || "Что-то пошло не так. Попробуйте позже.";
    super(message);
    this.status = status;
    this.body = body;
    this.fieldErrors = body?.fieldErrors || null;
  }
}

async function request(url, { method = "GET", body, token } = {}) {
  const headers = {};

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new ApiError(response.status, errorBody);
  }

  if (response.status === 204) return null;

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) return null;

  return response.json();
}

function getAdminToken() {
  return localStorage.getItem("admin_token") || "";
}

function getUserToken() {
  return localStorage.getItem("user_token") || "";
}

export const adminApi = {
  getSettings() {
    return request(`${BASE}/admin/categories/settings`, {
      token: getAdminToken(),
    });
  },

  getCategories(offset = 0, limit = 50, status) {
    const params = new URLSearchParams({
      offset: String(offset),
      limit: String(limit),
    });

    if (status && status !== "all") {
      params.set("status", status);
    }

    return request(`${BASE}/admin/categories?${params.toString()}`, {
      token: getAdminToken(),
    });
  },

  createCategory(body) {
    return request(`${BASE}/admin/categories`, {
      method: "POST",
      body,
      token: getAdminToken(),
    });
  },

  getCategory(id) {
    return request(`${BASE}/admin/categories/${id}`, {
      token: getAdminToken(),
    });
  },

  updateCategory(id, body) {
    return request(`${BASE}/admin/categories/${id}`, {
      method: "PATCH",
      body,
      token: getAdminToken(),
    });
  },

  runCategory(id) {
    return request(`${BASE}/admin/categories/${id}/run`, {
      method: "POST",
      token: getAdminToken(),
    });
  },

  pauseCategory(id) {
    return request(`${BASE}/admin/categories/${id}/pause`, {
      method: "POST",
      token: getAdminToken(),
    });
  },

  archiveCategory(id) {
    return request(`${BASE}/admin/categories/${id}/archive`, {
      method: "DELETE",
      token: getAdminToken(),
    });
  },

  createRule(categoryId, body) {
    return request(`${BASE}/admin/categories/${categoryId}/rule`, {
      method: "POST",
      body,
      token: getAdminToken(),
    });
  },

  getCategoryAudit(categoryId, limit = 50) {
    return request(`${BASE}/admin/categories/${categoryId}/audit?limit=${limit}`, {
      token: getAdminToken(),
    });
  },

  updateSettings(body) {
    return request(`${BASE}/admin/categories/settings`, {
      method: "POST",
      body,
      token: getAdminToken(),
    });
  },

  login(login, password) {
    return request(`${BASE}/admin/auth/login`, {
      method: "POST",
      body: { login, password },
    });
  },

  register(login, password) {
    return request(`${BASE}/admin/auth/register`, {
      method: "POST",
      body: { login, password },
    });
  },

  getPending() {
    return request(`${BASE}/admin/auth/pending`, {
      token: getAdminToken(),
    });
  },

  approve(adminId) {
    return request(`${BASE}/admin/auth/approve`, {
      method: "POST",
      body: { admin_id: adminId },
      token: getAdminToken(),
    });
  },

  decline(adminId) {
    return request(`${BASE}/admin/auth/decline`, {
      method: "POST",
      body: { admin_id: adminId },
      token: getAdminToken(),
    });
  },
};

export const userApi = {
  auth(userId) {
    return request(`${BASE}/users/${encodeURIComponent(userId)}/auth`);
  },

  getOffers() {
    return request(`${BASE}/offers/run`, {
      method: "POST",
      body: {},
      token: getUserToken(),
    });
  },

  submitSelection(categoryIds) {
    return request(`${BASE}/client/selection`, {
      method: "POST",
      body: { category_ids: categoryIds },
      token: getUserToken(),
    });
  },
};

export const wordlyApi = {
  start() {
    return request(`${BASE}/wordly/start`, {
      method: "POST",
      body: {},
      token: getUserToken(),
    });
  },

  guess(gameId, guess) {
    return request(`${BASE}/wordly/guess`, {
      method: "POST",
      body: { game_id: gameId, guess },
      token: getUserToken(),
    });
  },

  getState(gameId) {
    return request(`${BASE}/wordly/state?game_id=${encodeURIComponent(gameId)}`, {
      token: getUserToken(),
    });
  },

  getUserStatus() {
    return request(`${BASE}/wordly/user-status`, {
      token: getUserToken(),
    });
  },
};

export { ApiError };
