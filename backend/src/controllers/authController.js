import { login, signup } from "../services/authService.js";

export async function postSignup(req, res) {
  try {
    const { email, password, name, phone, countryCode } = req.body;
    // Validate that either email or phone is provided
    if (!email && !phone)
      return res
        .status(400)
        .json({ error: "Either email or phone number is required" });
    if (!password || !name)
      return res.status(400).json({ error: "Password and name are required" });

    const result = await signup({
      email,
      password,
      name,
      role: "patient",
      phone,
      countryCode,
    });
    return res.status(201).json(result);
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
}

export async function postLogin(req, res) {
  try {
    const { email, phone, password } = req.body;
    // Validate that either email or phone is provided
    if (!email && !phone)
      return res
        .status(400)
        .json({ error: "Either email or phone number is required" });
    if (!password)
      return res.status(400).json({ error: "Password is required" });

    const result = await login({ email, phone, password });
    return res.json(result);
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
}
