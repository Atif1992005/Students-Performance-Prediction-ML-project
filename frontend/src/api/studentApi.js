const BASE_URL = import.meta.env.VITE_API_URL || '';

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
  return handleResponse(res);
}

export async function predictDirect(features) {
  const res = await fetch(`${BASE_URL}/api/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(features),
  });
  return handleResponse(res);
}
