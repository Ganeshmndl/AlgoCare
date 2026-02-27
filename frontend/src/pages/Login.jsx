import { useState } from "react";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import api from "../lib/api.js";
import { setStoredAuth } from "../lib/auth.js";
import { useNavigate, Link } from "react-router-dom";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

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

export default function Login() {
  const [loginMethod, setLoginMethod] = useState("email"); // 'email' or 'phone'
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [toast, setToast] = useState({
    open: false,
    msg: "",
    severity: "error",
  });
  const nav = useNavigate();

  const submit = async () => {
    try {
      const payload = { password };
      if (loginMethod === "email") {
        payload.email = email;
      } else {
        payload.phone = phone;
        payload.countryCode = countryCode;
      }

      const r = await api.post("/api/auth/login", payload);
      setStoredAuth({ token: r.data.token, user: r.data.user });
      const role = r.data.user?.role;
      if (role === "admin") nav("/admin", { replace: true });
      else if (role === "doctor") nav("/doctor", { replace: true });
      else if (role === "patient") nav("/patient", { replace: true });
      else nav("/", { replace: true });
    } catch (e) {
      const err = e?.response?.data?.error || "Login failed";
      setMsg(err);
      setToast({ open: true, msg: err, severity: "error" });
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
            Login
          </Typography>

          <Box sx={{ mb: 2, display: "flex", gap: 1 }}>
            <Button
              variant={loginMethod === "email" ? "contained" : "outlined"}
              size="small"
              onClick={() => setLoginMethod("email")}
              fullWidth
            >
              Email
            </Button>
            <Button
              variant={loginMethod === "phone" ? "contained" : "outlined"}
              size="small"
              onClick={() => setLoginMethod("phone")}
              fullWidth
            >
              Phone
            </Button>
          </Box>

          {loginMethod === "email" ? (
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              sx={{ mb: 2 }}
            />
          ) : (
            <Grid container spacing={1} sx={{ mb: 2 }}>
              <Grid item xs={5}>
                <TextField
                  fullWidth
                  select
                  label="Country Code"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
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
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  placeholder="Digits only"
                  helperText={
                    countryCode === "+91"
                      ? "Expected 10 digits (India)"
                      : countryCode === "+1"
                        ? "Expected 10 digits (US/Canada)"
                        : "6–15 digits"
                  }
                />
              </Grid>
            </Grid>
          )}

          <TextField
            fullWidth
            type={toast._show ? "text" : "password"}
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            InputProps={{
              endAdornment: (
                <button
                  aria-label="toggle password"
                  onClick={() => setToast((t) => ({ ...t, _show: !t._show }))}
                  style={{
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    color: "inherit",
                  }}
                >
                  {toast._show ? "Hide" : "Show"}
                </button>
              ),
            }}
            sx={{ mb: 2 }}
          />

          <Button variant="contained" onClick={submit} fullWidth>
            Login
          </Button>

          <Button component={Link} to="/signup" sx={{ ml: 1, mt: 1 }}>
            Patient Signup
          </Button>

          {msg && (
            <Typography sx={{ mt: 2 }} color="error">
              {msg}
            </Typography>
          )}

          <Snackbar
            open={toast.open}
            autoHideDuration={6000}
            onClose={() => setToast({ ...toast, open: false })}
          >
            <Alert
              severity={toast.severity}
              onClose={() => setToast({ ...toast, open: false })}
            >
              {toast.msg}
            </Alert>
          </Snackbar>
        </CardContent>
      </Card>
    </Box>
  );
}
