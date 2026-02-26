import { login, signup } from '../services/authService.js';

export async function postSignup(req, res) {
  try {
    const { email, password, name } = req.body;
    if (!email || !password || !name) return res.status(400).json({ error: 'Missing fields' });
    const user = await signup({ email, password, name, role: 'patient' });
    return res.status(201).json({ user });
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
}

export async function postLogin(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Missing fields' });
    const result = await login({ email, password });
    return res.json(result);
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
}
