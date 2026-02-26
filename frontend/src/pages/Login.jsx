import { useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import api from '../lib/api.js';
import { setStoredAuth } from '../lib/auth.js';
import { useNavigate, Link } from 'react-router-dom';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'error' });
  const nav = useNavigate();
  const submit = async () => {
    try {
      const r = await api.post('/api/auth/login', { email, password });
      setStoredAuth({ token: r.data.token, user: r.data.user });
      const role = r.data.user?.role;
      if (role === 'admin') nav('/admin', { replace: true });
      else if (role === 'doctor') nav('/doctor', { replace: true });
      else if (role === 'patient') nav('/patient', { replace: true });
      else nav('/', { replace: true });
    } catch (e) {
      const err = e?.response?.data?.error || 'Login failed';
      setMsg(err);
      setToast({ open: true, msg: err, severity: 'error' });
    }
  };
  return (
    <Box sx={{ position:'relative', minHeight:'70vh', display:'grid', placeItems:'center' }}>
      <Box sx={{ position:'fixed', inset:0, backdropFilter:'blur(8px)', pointerEvents:'none' }} />
      <Card sx={{ minWidth: 360 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Login
          </Typography>
          <TextField fullWidth label="Email" value={email} onChange={(e) => setEmail(e.target.value)} sx={{ mb: 2 }} />
          <TextField fullWidth type="password" label="Password" value={password} onChange={(e) => setPassword(e.target.value)} sx={{ mb: 2 }} />
          <Button variant="contained" onClick={submit}>
            Login
          </Button>
          <Button component={Link} to="/signup" sx={{ ml: 1 }}>
            Patient Signup
          </Button>
          {msg && (
            <Typography sx={{ mt: 1 }} color="text.secondary">
              {msg}
            </Typography>
          )}
        </CardContent>
      </Card>
      <Snackbar open={toast.open} autoHideDuration={4000} onClose={()=>setToast(t=>({ ...t, open:false }))} anchorOrigin={{ vertical:'bottom', horizontal:'center' }}>
        <Alert onClose={()=>setToast(t=>({ ...t, open:false }))} severity={toast.severity} sx={{ width: '100%' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
