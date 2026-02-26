import { useEffect, useState } from 'react';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import { Activity, BedDouble, Timer, TicketPlus } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../lib/api.js';
import { getSocket } from '../lib/socket.js';
import { Link, useNavigate } from 'react-router-dom';
import DoctorDetailDialog from '../components/DoctorDetailDialog.jsx';
import InputAdornment from '@mui/material/InputAdornment';
import SearchIcon from '@mui/icons-material/Search';
import LogoMark from '../components/LogoMark.jsx';
import LocalHotelIcon from '@mui/icons-material/LocalHotel';
import AirIcon from '@mui/icons-material/Air';
import MonitorHeartIcon from '@mui/icons-material/MonitorHeart';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import Chip from '@mui/material/Chip';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';

export default function Home() {
  const [pulse, setPulse] = useState({ activeDoctors: 0, availableBeds: 0, avgWaitMin: 0 });
  const [doctorId, setDoctorId] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [email, setEmail] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [selected, setSelected] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [dept, setDept] = useState('');
  const [page, setPage] = useState(0);
  const pageSize = 5;
  const [emergency, setEmergency] = useState(false);
  const nav = useNavigate();

  useEffect(() => {
    api.get('/api/queue/pulse').then((r) => setPulse(r.data)).catch(() => {});
    api.get('/api/doctors').then((r) => setDoctors(r.data)).catch(() => {});
    const s = getSocket();
    s.on('pulse:update', (data) => setPulse(data));
    s.on('doctor:update', (card) => {
      setDoctors(prev => {
        const i = prev.findIndex(d => d.id === card.id);
        if (i === -1) return prev;
        const next = prev.slice();
        next[i] = { ...next[i], ...card };
        return next;
      });
    });
    return () => {
      s.off('pulse:update');
      s.off('doctor:update');
    };
  }, []);

  const requestTicket = async () => {
    setTicketMsg('');
    if (!doctorId || !email) return;
    const r = await api.post('/api/queue/ticket', { doctorId, email, name, age: Number(age)||undefined, priority: emergency ? 'emergency' : 'normal' });
    setTicketMsg(`Ticket created. Your token is ${r.data.token}`);
    setEmergency(false);
  };

  const card = (icon, label, value, color) => (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <Card sx={{ minHeight: 120 }}>
        <CardContent>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            {label}
          </Typography>
          <Typography variant="h4" color={color} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {icon}
            {value}
          </Typography>
        </CardContent>
      </Card>
    </motion.div>
  );

  return (
    <Grid container spacing={2}>
      {/* Hero */}
      <Grid item xs={12}>
        <Card>
          <CardContent sx={{ position:'relative', overflow:'hidden' }}>
            <div style={{ position:'absolute', right:-8, top:-12, opacity:0.1 }}>
              <LogoMark size={180} color="#023047" />
            </div>
            <Typography variant="h5" gutterBottom>AlgoCare — Live Hospital Operations</Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              Real-time queues, resources, and patient flows — aligned to your hospital’s departments.
            </Typography>
            <Button variant="contained" color="primary" sx={{ mr: 1 }} onClick={()=>nav('/opd')} endIcon={<ArrowForwardIcon />}>Explore OPD</Button>
            <Button variant="outlined" onClick={()=>nav('/resources')} endIcon={<ArrowForwardIcon />}>View Resources</Button>
          </CardContent>
        </Card>
      </Grid>
      <Grid item xs={12}>
        <Card>
          <CardContent>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
              <Chip label={`On Duty · ${doctors.filter(d=>d.available).length}`} color="primary" />
              <Chip label={`Emergencies · ${doctors.reduce((a,b)=>a+(b.emergencyCount||0),0)}`} color="error" />
              <Chip label={`Beds · ${pulse.availableBeds} available`} color="info" />
              <Chip label={`Avg Wait · ${pulse.avgWaitMin} min`} />
            </div>
          </CardContent>
        </Card>
      </Grid>
      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Grid container spacing={2}>
              <Grid item xs={12} md={3}>
                <Card sx={{ height: '100%', cursor: 'pointer' }} onClick={()=>nav('/opd')}>
                  <CardContent>
                    <Typography variant="subtitle1" sx={{ display:'flex', alignItems:'center', gap:1 }}><MonitorHeartIcon fontSize="small" /> Live OPD</Typography>
                    <Typography color="text.secondary" sx={{ fontSize: 13 }}>
                      Real-time queues with ETAs, emergency triage, and per-doctor patient details.
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={3}>
                <Card sx={{ height: '100%', cursor: 'pointer' }} onClick={()=>nav('/resources')}>
                  <CardContent>
                    <Typography variant="subtitle1" sx={{ display:'flex', alignItems:'center', gap:1 }}><LocalHotelIcon fontSize="small" /> Beds</Typography>
                    <Typography color="text.secondary" sx={{ fontSize: 13 }}>
                      ICU, Emergency, and General beds — live availability and utilization trends.
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={3}>
                <Card sx={{ height: '100%', cursor: 'pointer' }} onClick={()=>nav('/resources')}>
                  <CardContent>
                    <Typography variant="subtitle1" sx={{ display:'flex', alignItems:'center', gap:1 }}><AirIcon fontSize="small" /> Oxygen</Typography>
                    <Typography color="text.secondary" sx={{ fontSize: 13 }}>
                      Live stock with consumption history for planning and alerting.
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={3}>
                <Card sx={{ height: '100%', cursor: 'pointer' }} onClick={()=>nav('/resources')}>
                  <CardContent>
                    <Typography variant="subtitle1" sx={{ display:'flex', alignItems:'center', gap:1 }}><MonitorHeartIcon fontSize="small" /> Ventilators</Typography>
                    <Typography color="text.secondary" sx={{ fontSize: 13 }}>
                      Real-time availability across wards for rapid response.
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Grid>
      {/* Removed old inline search/pagination block per requirement */}
      <Grid item xs={12} md={4}>
        {card(<Activity size={28} color="#10b981" />, 'Active Doctors', pulse.activeDoctors, 'primary')}
      </Grid>
      <Grid item xs={12} md={4}>
        {card(<BedDouble size={28} color="#1e293b" />, 'Available Beds', pulse.availableBeds, 'info')}
      </Grid>
      <Grid item xs={12} md={4}>
        {card(<Timer size={28} color="#ef4444" />, 'Avg Wait (min)', pulse.avgWaitMin, 'secondary')}
      </Grid>
      <Grid item xs={12} md={8}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Generate OPD Ticket
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={5}>
                <div>
                  <Typography variant="caption" color="text.secondary">Select Doctor</Typography>
                  <select value={doctorId} onChange={(e)=>setDoctorId(e.target.value)} style={{ display:'block', width:'100%', padding:'12px', borderRadius:8, border:'1px solid rgba(0,0,0,0.23)' }}>
                    <option value=""></option>
                    {doctors.map(d => <option key={d.id} value={d.id}>{d.name} • {d.department}</option>)}
                  </select>
                </div>
              </Grid>
              <Grid item xs={12} md={3}>
                <TextField label="Your Email" fullWidth value={email} onChange={(e) => setEmail(e.target.value)} />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField label="Name" fullWidth value={name} onChange={(e) => setName(e.target.value)} />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField label="Age" type="number" fullWidth value={age} onChange={(e) => setAge(e.target.value)} />
              </Grid>
              <Grid item xs={12} md={2} sx={{ display: 'flex', alignItems: 'center' }}>
                <FormControlLabel control={<Checkbox checked={emergency} onChange={(e)=>setEmergency(e.target.checked)} />} label="Emergency" />
              </Grid>
              <Grid item xs={12} md={2} sx={{ display: 'flex', alignItems: 'center' }}>
                <Button variant="contained" color="primary" startIcon={<TicketPlus size={18} />} onClick={requestTicket} fullWidth>
                  Get Ticket
                </Button>
              </Grid>
            </Grid>
            {ticketMsg && (
              <Typography sx={{ mt: 2 }} color="primary">
                {ticketMsg}
              </Typography>
            )}
          </CardContent>
        </Card>
      </Grid>
      {/* Move full OPD list into /opd page; keep only card navigation on Home */}
      {/* Removed inline Doctors Live OPD list per requirement */}
      {/* Resources summary remains below; detailed view available at /resources */}
      {/* OPD card navigation at the top now routes to /opd */}
      <Grid item xs={12} md={4} id="doctors-opd" sx={{ display: 'none' }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Doctors Live OPD
            </Typography>
            <Grid container spacing={1}>
              {doctors
                .filter(d => (!dept || d.department === dept) && d.name.toLowerCase().includes(search.toLowerCase()))
                .slice(page*pageSize, page*pageSize+pageSize)
                .map((d) => (
                <Grid item xs={12} key={d.id}>
                  <motion.div initial={{ opacity: 0, y: 0 }} animate={{ opacity: 1, y: 0 }}>
                    <Card sx={{ textDecoration: 'none', cursor: 'pointer' }} onClick={()=>{setSelected(d); setDialogOpen(true);}}>
                      <CardContent>
                        <Typography variant="subtitle1">{d.name}</Typography>
                        <Typography color="text.secondary">
                          {d.department} • Queue {d.queueLength} • T {d.avgT} min • Current {d.currentToken}
                        </Typography>
                        {d.emergencyCount>0 && <Chip size="small" color="error" label={`Emergency ${d.emergencyCount}`} sx={{ ml: 1 }} />}
                        <Button variant="text" size="small" component={Link} to={`/queue/${d.id}`} sx={{ mt: 1 }}>
                          Go to Live Queue
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </CardContent>
        </Card>
      </Grid>
      <DoctorDetailDialog open={dialogOpen} onClose={()=>setDialogOpen(false)} doctor={selected} />
      <Grid item xs={12} id="resources">
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>Resources Live</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <Card><CardContent>
                  <Typography variant="subtitle2">Beds</Typography>
                  <Typography color="text.secondary">Available: {pulse.availableBeds}</Typography>
                  <Typography color="text.secondary" sx={{ mt: 1 }}>ICU, Emergency and General beds updated live.</Typography>
                </CardContent></Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card><CardContent>
                  <Typography variant="subtitle2">Oxygen</Typography>
                  <Typography color="text.secondary">Live stock visible in Admin. Usage trends in seed data.</Typography>
                </CardContent></Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card><CardContent>
                  <Typography variant="subtitle2">Ventilators</Typography>
                  <Typography color="text.secondary">Real-time availability per ward.</Typography>
                </CardContent></Card>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Grid>
      <Grid item xs={12} sx={{ mt: 2 }}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>About AlgoCare</Typography>
            <Typography color="text.secondary" sx={{ mb: 1 }}>
              Reducing the Wait, Prioritizing the Life — a modern, real-time hospital resource & queue management platform.
            </Typography>
            <Typography variant="subtitle1">Core Features</Typography>
            <ul>
              <li>Live OPD queues with moving-average ETAs updated via Socket.io</li>
              <li>Real-time resource pulse: beds, oxygen, ventilators</li>
              <li>OPD ticketing by email with automatic history linking</li>
              <li>Role dashboards for Patients, Doctors, and Admins</li>
              <li>Working-hours and appointment slots for doctors</li>
              <li>Secure JWT auth with patient-only signup; admin provisions doctors</li>
            </ul>
            <Typography variant="subtitle1" sx={{ mt: 1 }}>Design System</Typography>
            <ul>
              <li>60-30-10 color balance: Off-White backgrounds, blue/green branding, teal/orange accents</li>
              <li>High-contrast typography using dark gray/ink for readability</li>
              <li>Glassmorphism surfaces and subtle motion for clarity</li>
              <li>Dark mode for night-shift staff</li>
            </ul>
            <Typography variant="subtitle1" sx={{ mt: 1 }}>Company & Policies</Typography>
            <ul>
              <li>About Us: Patient-first software focused on reducing wait times</li>
              <li>Privacy Policy: Data used strictly for care delivery; no third-party sharing</li>
              <li>Contact: support@algocare.com</li>
            </ul>
          </CardContent>
        </Card>
      </Grid>
      <Grid item xs={12} sx={{ mt: 2, mb: 2 }}>
        <Card>
          <CardContent sx={{ display:'flex', flexWrap:'wrap', gap:2, justifyContent:'space-between', alignItems:'center' }}>
            <Typography color="text.secondary">© {new Date().getFullYear()} AlgoCare</Typography>
            <div>
              <Button size="small" onClick={()=>nav('/about')}>About</Button>
              <Button size="small" onClick={()=>nav('/privacy')}>Privacy</Button>
              <Button size="small" onClick={()=>nav('/opd')}>OPD</Button>
              <Button size="small" onClick={()=>nav('/resources')}>Resources</Button>
            </div>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}
