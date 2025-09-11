const BASE_URL = import.meta.env.VITE_API_BASE || '/api';

class ApiError extends Error {
  constructor(message, status, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request(method, endpoint, body = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include'
  };

  // Add mutation header for POST/PUT/DELETE
  if (['POST', 'PUT', 'DELETE'].includes(method)) {
    options.headers['X-Requested-With'] = 'XMLHttpRequest';
  }

  if (body) {
    options.body = JSON.stringify(body);
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, options);
  
  let data;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new ApiError(
      data?.error?.message || 'Something went wrong',
      res.status,
      data?.error?.code || 'UNKNOWN'
    );
  }

  return data;
}

export const api = {
  get: (endpoint) => request('GET', endpoint),
  post: (endpoint, body) => request('POST', endpoint, body),
  put: (endpoint, body) => request('PUT', endpoint, body),
  delete: (endpoint) => request('DELETE', endpoint)
};

export { ApiError };

