import { convertAssignmentPercentToCategory } from '../utils/featureConfig';

const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const BASE_URL = rawApiUrl && !/^https?:\/\//i.test(rawApiUrl) ? `https://${rawApiUrl}` : rawApiUrl;
const PREDICTIONS_CACHE_KEY = 'academic_risk_predictions_cache';

export function getCachedPredictions() {
  try {
    const raw = localStorage.getItem(PREDICTIONS_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveCachedPredictions(preds) {
  try {
    if (preds && typeof preds === 'object' && Object.keys(preds).length > 0) {
      const existing = getCachedPredictions();
      const merged = { ...existing, ...preds };
      localStorage.setItem(PREDICTIONS_CACHE_KEY, JSON.stringify(merged));
      return merged;
    }
  } catch (err) {
    console.error('Failed to cache predictions:', err);
  }
  return preds;
}

async function handleResponse(response) {
  if (!response.ok) {
    let errorDetail = `Request failed with status ${response.status}`;
    try {
      const errorJson = await response.json();
      if (errorJson.message) {
        errorDetail = errorJson.message;
      } else if (errorJson.fields) {
        errorDetail = Object.entries(errorJson.fields)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ');
      } else if (errorJson.error) {
        errorDetail = errorJson.error;
      }
    } catch {
      // Body was not JSON
    }
    const err = new Error(errorDetail);
    err.status = response.status;
    throw err;
  }
  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export async function login(username, password) {
  const res = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await handleResponse(res);
  if (data && data.token) {
    localStorage.setItem('academic_risk_user', JSON.stringify(data));
  }
  return data;
}

export function getCurrentUser() {
  try {
    const stored = localStorage.getItem('academic_risk_user');
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function logout() {
  localStorage.removeItem('academic_risk_user');
}

export async function getStudents() {
  const res = await fetch(`${BASE_URL}/api/students`);
  return handleResponse(res);
}

export async function getStudentById(id) {
  const res = await fetch(`${BASE_URL}/api/students/${id}`);
  return handleResponse(res);
}

export async function createStudent(studentData) {
  const res = await fetch(`${BASE_URL}/api/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(studentData),
  });
  return handleResponse(res);
}

export async function updateStudent(id, studentData) {
  const res = await fetch(`${BASE_URL}/api/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(studentData),
  });
  return handleResponse(res);
}

export async function deleteStudent(id) {
  const res = await fetch(`${BASE_URL}/api/students/${id}`, {
    method: 'DELETE',
  });
  return handleResponse(res);
}

export async function predictStudent(id) {
  const res = await fetch(`${BASE_URL}/api/students/${id}/predict`, {
    method: 'POST',
  });
  const data = await handleResponse(res);
  if (data) {
    saveCachedPredictions({ [id]: data });
  }
  return data;
}

export async function getAllStudentPredictions() {
  const res = await fetch(`${BASE_URL}/api/students/predictions`);
  const data = await handleResponse(res);
  if (data && typeof data === 'object') {
    saveCachedPredictions(data);
  }
  return data;
}

export async function predictAllStudents() {
  const res = await fetch(`${BASE_URL}/api/students/predict-all`, {
    method: 'POST',
  });
  const data = await handleResponse(res);
  if (data && typeof data === 'object') {
    saveCachedPredictions(data);
  }
  return data;
}

export async function predictDirect(features) {
  const payload = { ...features };
  const rawAssign = payload.Assignments_Percent ?? payload.Assignment_Completion_Percent;
  if (rawAssign !== undefined) {
    payload.Assignments_Percent = convertAssignmentPercentToCategory(rawAssign);
  }
  const res = await fetch(`${BASE_URL}/api/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function uploadStudentsCsv(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${BASE_URL}/api/students/upload-csv`, {
    method: 'POST',
    body: formData,
  });
  return handleResponse(res);
}

export async function getFacultyMessages() {
  const res = await fetch(`${BASE_URL}/api/messages`);
  return handleResponse(res);
}

export async function createFacultyMessage(payload) {
  const res = await fetch(`${BASE_URL}/api/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return handleResponse(res);
}

export async function deleteFacultyMessage(id) {
  const res = await fetch(`${BASE_URL}/api/messages/${id}`, {
    method: 'DELETE',
  });
  return handleResponse(res);
}

export async function getStudentMessages(studentId) {
  const res = await fetch(`${BASE_URL}/api/messages/student/${studentId}`);
  return handleResponse(res);
}

export async function resetStudentPassword(studentId, newPassword) {
  const res = await fetch(`${BASE_URL}/api/auth/students/${studentId}/reset-password`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ newPassword }),
  });
  return handleResponse(res);
}
