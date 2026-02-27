import { useState } from "react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import api from "../lib/api.js";
import { useNavigate } from "react-router-dom";

// Common country codes
const COUNTRY_CODES = [
  { code: "+1", country: "USA/Canada", flag: "🇺🇸" },
  { code: "+44", country: "UK", flag: "🇬🇧" },
  { code: "+91", country: "India", flag: "🇮🇳" },
  { code: "+86", country: "China", flag: "🇨🇳" },
  { code: "+81", country: "Japan", flag: "🇯🇵" },
  { code: "+33", country: "France", flag: "🇫🇷" },
  { code: "+49", country: "Germany", flag: "🇩🇪" },
  { code: "+39", country: "Italy", flag: "🇮🇹" },
  { code: "+34", country: "Spain", flag: "🇪🇸" },
  { code: "+61", country: "Australia", flag: "🇦🇺" },
  { code: "+55", country: "Brazil", flag: "🇧🇷" },
  { code: "+234", country: "Nigeria", flag: "🇳🇬" },
  { code: "+27", country: "South Africa", flag: "🇿🇦" },
];

export default function Signup() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    countryCode: "+91",
    password: "",
  });
  const [msg, setMsg] = useState("");
  const [errors, setErrors] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [signupMethod, setSignupMethod] = useState("email"); // 'email' or 'phone'
  const nav = useNavigate();

  const validatePhone = (value) => {
    const digits = String(value || "").replace(/\D/g, "");
    if (!digits) return "Phone number is required";
    if (!/^\d{6,15}$/.test(digits)) return "Use 6-15 digits only";
    return "";
  };

  const validateEmail = (value) => {
    if (!value) return "Email is required";
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(value) ? "" : "Invalid email format";
  };

  const submit = async () => {
    try {
      const payload = {
        name: form.name,
        password: form.password,
        countryCode: form.countryCode,
      };

      const newErrors = { name: "", email: "", phone: "", password: "" };
      if (!form.name) newErrors.name = "Name is required";
      if (!form.password || form.password.length < 6)
        newErrors.password = "Password must be at least 6 characters";
      if (signupMethod === "email") {
        newErrors.email = validateEmail(form.email);
      } else {
        newErrors.phone = validatePhone(form.phone);
      }
      setErrors(newErrors);
      if (Object.values(newErrors).some(Boolean)) return;

      if (signupMethod === "email") {
        payload.email = form.email.trim();
      } else {
        payload.phone = String(form.phone).replace(/\D/g, "");
      }

      await api.post("/api/auth/signup", payload);
      setMsg("Signup successful. Please login.");
      setTimeout(() => nav("/login", { replace: true }), 600);
    } catch (e) {
      const err = e.response?.data?.error || "Signup failed";
      setMsg(err);
    }
  };

  return (
    <Box
      sx={{
        position: "relative",
        minHeight: "70vh",
        display: "grid",
        placeItems: "center",
      }}
    >
      <Box
        sx={{
          position: "fixed",
          inset: 0,
          backdropFilter: "blur(8px)",
          pointerEvents: "none",
        }}
      />
      <Card sx={{ minWidth: 420 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Patient Signup
          </Typography>

          <Box sx={{ mb: 2, display: "flex", gap: 1 }}>
            <Button
              variant={signupMethod === "email" ? "contained" : "outlined"}
              size="small"
              onClick={() => setSignupMethod("email")}
              fullWidth
            >
              Email
            </Button>
            <Button
              variant={signupMethod === "phone" ? "contained" : "outlined"}
              size="small"
              onClick={() => setSignupMethod("phone")}
              fullWidth
            >
              Phone
            </Button>
          </Box>

          <TextField
            fullWidth
            label="Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            sx={{ mb: 2 }}
          />

          {signupMethod === "email" ? (
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={form.email}
              error={Boolean(errors.email)}
              helperText={errors.email}
              onChange={(e) => {
                const v = e.target.value;
                setForm({ ...form, email: v });
                setErrors((er) => ({
                  ...er,
                  email: v ? validateEmail(v) : "Email is required",
                }));
              }}
              sx={{ mb: 2 }}
            />
          ) : (
            <Grid container spacing={1} sx={{ mb: 2 }}>
              <Grid item xs={5}>
                <TextField
                  fullWidth
                  select
                  label="Country Code"
                  value={form.countryCode}
                  onChange={(e) =>
                    setForm({ ...form, countryCode: e.target.value })
                  }
                  SelectProps={{
                    native: true,
                  }}
                >
                  {COUNTRY_CODES.map((cc) => (
                    <option key={cc.code} value={cc.code}>
                      {cc.flag} {cc.country} ({cc.code})
                    </option>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={7}>
                <TextField
                  fullWidth
                  label="Phone Number"
                  type="tel"
                  value={form.phone}
                  error={Boolean(errors.phone)}
                  helperText={
                    errors.phone ||
                    (form.countryCode === "+91"
                      ? "Expected 10 digits (India)"
                      : form.countryCode === "+1"
                        ? "Expected 10 digits (US/Canada)"
                        : "Digits only, 6–15 length")
                  }
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, "");
                    setForm({ ...form, phone: digits });
                    setErrors((er) => ({
                      ...er,
                      phone: digits ? validatePhone(digits) : "",
                    }));
                  }}
                  placeholder="10 digit number"
                />
              </Grid>
            </Grid>
          )}

          <TextField
            fullWidth
            type={form._show ? "text" : "password"}
            label="Password"
            value={form.password}
            error={Boolean(errors.password)}
            helperText={errors.password}
            onChange={(e) => {
              const v = e.target.value;
              setForm({ ...form, password: v });
              setErrors((er) => ({
                ...er,
                password:
                  v && v.length >= 6
                    ? ""
                    : "Password must be at least 6 characters",
              }));
            }}
            InputProps={{
              endAdornment: (
                <button
                  aria-label="toggle password"
                  onClick={() => setForm((f) => ({ ...f, _show: !f._show }))}
                  style={{
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    color: "inherit",
                  }}
                >
                  {form._show ? "Hide" : "Show"}
                </button>
              ),
            }}
            sx={{ mb: 2 }}
          />
          {msg &&
            /already in use/i.test(msg) &&
            signupMethod === "phone" && (
              <Typography color="text.secondary" sx={{ fontSize: 12, mb: 1 }}>
                This phone is already registered. Try Login with Phone. If you
                booked tickets earlier with this number, your history will load
                after login.
              </Typography>
            )}
          {msg && /already in use/i.test(msg) && signupMethod === "phone" && (
            <Button onClick={()=> nav('/login')} size="small" sx={{ mb: 1 }}>
              Go to Login with Phone
            </Button>
          )}

          <Button variant="contained" onClick={submit} fullWidth>
            Create Account
          </Button>

          {msg && (
            <Typography
              sx={{ mt: 1 }}
              color={msg.includes("successful") ? "success" : "error"}
            >
              {msg}
            </Typography>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
