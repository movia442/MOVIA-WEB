/**
 * Almacenamiento local: usuarios, sesión actual y progreso.
 * Soporta múltiples usuarios; al registrarse o usar Google se guardan los datos
 * y solo necesitan iniciar sesión la próxima vez.
 */

const USERS_KEY = 'movia_users';
const CURRENT_USER_KEY = 'movia_current';
const PROGRESS_KEY = 'movia_progress';

export const PROFILE_LEVELS = {
  principiante: {
    label: 'Principiante',
    description: 'Estás empezando a entrenar. Te guiaremos paso a paso con ejercicios básicos.',
  },
  intermedio: {
    label: 'Intermedio',
    description: 'Ya tienes experiencia. Ejercicios más intensos y variados.',
  },
  avanzado: {
    label: 'Avanzado',
    description: 'Experienciado. Rutinas desafiantes para maximizar tu rendimiento.',
  },
};

function getUsers() {
  try {
    let data = localStorage.getItem(USERS_KEY);
    if (!data) {
      const legacy = localStorage.getItem('movia_user');
      if (legacy) {
        try {
          const user = JSON.parse(legacy);
          if (user?.email) {
          const users = { [user.email.toLowerCase()]: user };
          saveUsers(users);
          localStorage.setItem(CURRENT_USER_KEY, user.email.toLowerCase());
          localStorage.removeItem('movia_user');
          return users;
          }
        } catch (_) {
          localStorage.removeItem('movia_user');
        }
      }
      return {};
    }
    return JSON.parse(data);
  } catch {
    return {};
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function loadUser() {
  try {
    const currentEmail = localStorage.getItem(CURRENT_USER_KEY);
    if (!currentEmail) return null;
    const users = getUsers();
    const user = users[currentEmail] || null;
    if (!user && currentEmail) {
      localStorage.removeItem(CURRENT_USER_KEY);
    }
    return user;
  } catch {
    return null;
  }
}

export function saveUser(user) {
  if (!user?.email) return;
  const users = getUsers();
  users[user.email.toLowerCase()] = { ...users[user.email.toLowerCase()], ...user };
  saveUsers(users);
  localStorage.setItem(CURRENT_USER_KEY, user.email.toLowerCase());
}

export function hasProfileLevel() {
  const user = loadUser();
  return !!(user?.profile_level);
}

export function setProfileLevel(level) {
  const user = loadUser() || {};
  user.profile_level = level;
  saveUser(user);
}

export function saveUserFromForm(name, lastname, birthdate, email, password) {
  const key = (email || '').trim().toLowerCase();
  const users = getUsers();
  const existing = users[key] || {};
  users[key] = {
    ...existing,
    name: (name || '').trim(),
    lastname: (lastname || '').trim(),
    birthdate: (birthdate || '').trim(),
    email: (email || '').trim(),
    password: password || existing.password,
    source: 'form',
  };
  saveUsers(users);
  localStorage.setItem(CURRENT_USER_KEY, key);
}

export function saveUserFromGoogle(email, name, picture = '') {
  const key = (email || '').trim().toLowerCase();
  const users = getUsers();
  const existing = users[key] || {};
  const parts = (name || '').trim().split(/\s+/);
  users[key] = {
    ...existing,
    email: (email || '').trim(),
    name: parts[0] || '',
    lastname: parts.slice(1).join(' ') || '',
    picture: picture || '',
    source: 'google',
  };
  saveUsers(users);
  localStorage.setItem(CURRENT_USER_KEY, key);
}

export function loginWithEmail(email, password) {
  const key = (email || '').trim().toLowerCase();
  const users = getUsers();
  const user = users[key];
  if (!user) return false;
  if (user.source === 'google') {
    localStorage.setItem(CURRENT_USER_KEY, key);
    return true;
  }
  if (user.password === password) {
    localStorage.setItem(CURRENT_USER_KEY, key);
    return true;
  }
  return false;
}

export function addSession(exercise, repetitions) {
  const user = loadUser();
  const userKey = user?.email?.toLowerCase() || 'guest';
  const data = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
  if (!data[userKey]) data[userKey] = { sessions: [] };
  data[userKey].sessions.push({
    datetime: new Date().toISOString(),
    exercise,
    repetitions,
  });
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(data));
}

export function getStats() {
  const user = loadUser();
  const userKey = user?.email?.toLowerCase() || 'guest';
  let data = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
  if (Array.isArray(data?.sessions)) {
    data = { [userKey]: { sessions: data.sessions } };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(data));
  }
  const sessions = data[userKey]?.sessions || [];
  const totals = {};
  for (const s of sessions) {
    const ex = s.exercise || 'desconocido';
    totals[ex] = (totals[ex] || 0) + (s.repetitions || 0);
  }
  return totals;
}

export function logout() {
  localStorage.removeItem(CURRENT_USER_KEY);
}
