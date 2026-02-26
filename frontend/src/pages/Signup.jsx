import { useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import api from '../lib/api.js';
import { useNavigate } from 'react-router-dom';

export default function Signup() {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [msg, setMsg] = useState('');
  const nav = useNavigate();
  const submit = async () => {
    try {
      await api.post('/api/auth/signup', form);
      setMsg('Signup successful. Please login.');
      setTimeout(()=>nav('/login', { replace: true }), 600);
    } catch (e) {
      setMsg(e.response?.data?.error || 'Signup failed');
    }
  };
  return (
    <Box sx={{ position:'relative', minHeight:'70vh', display:'grid', placeItems:'center' }}>
      <Box sx={{ position:'fixed', inset:0, backdropFilter:'blur(8px)', pointerEvents:'none' }} />
      <Card sx={{ minWidth: 360 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>Patient Signup</Typography>
          <TextField fullWidth label="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} sx={{ mb: 2 }} />
          <TextField fullWidth label="Email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} sx={{ mb: 2 }} />
          <TextField fullWidth type="password" label="Password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} sx={{ mb: 2 }} />
          <Button variant="contained" onClick={submit}>Create Account</Button>
          {msg && <Typography sx={{ mt: 1 }} color="text.secondary">{msg}</Typography>}
        </CardContent>
      </Card>
    </Box>
  );
}
