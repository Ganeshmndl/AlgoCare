export function getStoredAuth() {
  try {
    const token = localStorage.getItem('algocare_token');
    const user = JSON.parse(localStorage.getItem('algocare_user') || 'null');
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
}

export function setStoredAuth({ token, user }) {
  if (token) localStorage.setItem('algocare_token', token);
  if (user) localStorage.setItem('algocare_user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('algocare_token');
  localStorage.removeItem('algocare_user');
}

