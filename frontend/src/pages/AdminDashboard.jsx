import { useEffect, useState } from 'react';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Divider from '@mui/material/Divider';
import api from '../lib/api.js';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import DeleteIcon from '@mui/icons-material/Delete';
import LockResetIcon from '@mui/icons-material/LockReset';
import HistoryIcon from '@mui/icons-material/History';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Pagination from '@mui/material/Pagination';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import EditIcon from '@mui/icons-material/Edit';
import { getSocket } from '../lib/socket.js';

export default function AdminDashboard() {
  const [resources, setResources] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ type: 'bed', subtype: '', status: 'available', quantity: 1 });
  const [docForm, setDocForm] = useState({ email: '', name: '', department: '', specialty: '', education: '' });
  const [patients, setPatients] = useState([]);
  const [patientForm, setPatientForm] = useState({ name: '', email: '' });
  const [appts, setAppts] = useState([]);
  const [filters, setFilters] = useState({ email: '', doctorId: '', status: '' });
  const [doctors, setDoctors] = useState([]);
  const [tab, setTab] = useState('resources');
  const [selIds, setSelIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('');
  const [pwdUser, setPwdUser] = useState(null);
  const [pwd, setPwd] = useState('');
  const [detail, setDetail] = useState(null);
  const [toast, setToast] = useState({ open: false, msg: '', severity: 'success' });
  const [page, setPage] = useState(1);
  const [searchText, setSearchText] = useState('');
  const pageSize = 8;
  const DEPARTMENTS = ['General Medicine','Cardiology','Orthopedics','Gynecology','Pediatrics','ENT','Dermatology','Neurology','Psychiatry','Urology','Ophthalmology','Dental'];
  const [editRes, setEditRes] = useState(null);
  const [areas, setAreas] = useState([]);
  const [editUser, setEditUser] = useState(null);
  const [capRows, setCapRows] = useState([]);
  const [capSel, setCapSel] = useState([]);
  const [capDefault, setCapDefault] = useState(20);
  const [capDate, setCapDate] = useState('');
  const [capValue, setCapValue] = useState('');
  const load = async () => {
    const r = await api.get('/api/admin/resources');
    setResources(r.data);
    const u = await api.get('/api/admin/users');
    setUsers(u.data);
    const ps = await api.get('/api/admin/patients');
    setPatients(ps.data);
    const d = await api.get('/api/doctors');
    setDoctors(d.data);
  };
  useEffect(() => { load(); }, []);
  const loadCapacity = async () => {
    const r = await api.get('/api/admin/opd/capacity');
    setCapRows(r.data);
  };
  const createResource = async () => {
    await api.post('/api/admin/resources', form);
    setForm({ type: 'bed', subtype: '', status: 'available', quantity: 1 });
    load();
  };
  const updateResource = async (id, status) => {
    await api.put(`/api/admin/resources/${id}`, { status });
    load();
  };
  const deleteResource = async (id) => {
    await api.delete(`/api/admin/resources/${id}`);
    load();
  };
  const createDoctor = async () => {
    await api.post('/api/admin/users/doctor', { ...docForm, password: 'Doctor@123' });
    setDocForm({ email: '', name: '', department: '', specialty: '', education: '' });
    load();
  };
  const resetPassword = async (userId) => {
    setPwdUser(userId);
    setPwd('');
  };
  const savePassword = async () => {
    try {
      await api.put(`/api/admin/users/${pwdUser}/password`, { password: pwd || 'Reset@123' });
      setPwdUser(null);
      setToast({ open: true, msg: 'Password updated', severity: 'success' });
    } catch {
      setToast({ open: true, msg: 'Failed to reset password', severity: 'error' });
    }
  };
  const removeUser = async (userId) => {
    await api.delete(`/api/admin/users/${userId}`);
    load();
  };
  const createPatient = async () => {
    await api.post('/api/admin/patients', { ...patientForm, password: 'Patient@123' });
    setPatientForm({ name: '', email: '' });
    load();
  };
  const deletePatient = async (patientId) => {
    await api.delete(`/api/admin/patients/${patientId}`);
    load();
  };
  const loadAppointments = async () => {
    const params = new URLSearchParams();
    if (filters.email) params.set('email', filters.email);
    if (filters.doctorId) params.set('doctorId', filters.doctorId);
    if (filters.status) params.set('status', filters.status);
    const r = await api.get(`/api/admin/appointments?${params.toString()}`);
    setAppts(r.data);
    setPage(1);
  };
  useEffect(()=>{
    const s = getSocket();
    const refresh = () => { if (tab==='resources') load(); };
    s.on('resources:dirty', refresh);
    return ()=>{ s.off('resources:dirty', refresh); };
  }, [tab]);
  const applyBulk = async () => {
    if (!bulkStatus || selIds.length===0) return;
    for (const id of selIds) {
      try { await api.put(`/api/admin/resources/${id}`, { status: bulkStatus }); } catch {}
    }
    setSelIds([]);
    setBulkStatus('');
    load();
    setToast({ open: true, msg: 'Bulk status applied', severity: 'success' });
  };
  const statuses = ['available', 'occupied', 'maintenance'];
  const pagedAppts = appts.filter(a => !searchText || a.patientEmail?.toLowerCase().includes(searchText.toLowerCase()) || `${a.token}`.includes(searchText)).slice((page-1)*pageSize, (page-1)*pageSize + pageSize);
  useEffect(()=>{
    const t = setTimeout(()=>{
      if (tab==='appointments') loadAppointments();
    }, 400);
    return ()=>clearTimeout(t);
  }, [filters.email, filters.doctorId, filters.status, tab]);
  return (
    <Grid container spacing={2}>
      <Grid item xs={12}><Typography variant="h5">Admin Command Center</Typography></Grid>
      <Grid item xs={12}>
        <Card><CardContent>
          <Tabs
            value={tab}
            onChange={(_e,v)=>setTab(v)}
            variant="scrollable"
            scrollButtons
            allowScrollButtonsMobile
            sx={{ '.MuiTabs-scrollButtons': { '&.Mui-disabled': { opacity: 0.3 } } }}
          >
            <Tab value="resources" label="Resources" />
            <Tab value="patients" label="Patients" />
            <Tab value="doctors" label="Doctors" />
            <Tab value="appointments" label="Appointments" />
            <Tab value="createDoctor" label="Create Doctor" />
            <Tab value="users" label="Users" />
            <Tab value="capacity" label="OPD Capacity" />
          </Tabs>
        </CardContent></Card>
      </Grid>
      {tab==='capacity' && (
        <Grid item xs={12} md={10}>
          <Card><CardContent>
            <Typography variant="h6">OPD Capacity Planner</Typography>
            <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center', margin: '8px 0' }}>
              <Button size="small" onClick={loadCapacity}>Refresh</Button>
              <TextField size="small" type="number" label="Default per-day" value={capDefault} onChange={e=>setCapDefault(Number(e.target.value)||0)} />
              <Button size="small" variant="outlined" onClick={async ()=>{
                try {
                  if (capSel.length===0) return;
                  await api.put('/api/admin/opd/capacity/default', { doctorIds: capSel, defaultDailyOpdCap: Number(capDefault)||0 });
                  await loadCapacity();
                  setToast({ open: true, msg: 'Default capacity updated', severity: 'success' });
                } catch (e) {
                  setToast({ open: true, msg: e?.response?.data?.error || 'Failed to update default', severity: 'error' });
                }
              }}>Set Default For Selected</Button>
              <TextField size="small" type="date" label="Future date" InputLabelProps={{ shrink: true }} value={capDate} onChange={e=>setCapDate(e.target.value)} />
              <TextField size="small" type="number" label="Cap" value={capValue} onChange={e=>setCapValue(e.target.value)} />
              <Button size="small" variant="outlined" onClick={async ()=>{
                try {
                  if (!capDate || capSel.length===0) return;
                  const plans = capSel.map(id => ({ doctorId: id, date: capDate, cap: Number(capValue)||0 }));
                  await api.put('/api/admin/opd/capacity/plan', { plans });
                  await loadCapacity();
                  setToast({ open: true, msg: 'Capacity plan saved', severity: 'success' });
                } catch (e) {
                  setToast({ open: true, msg: e?.response?.data?.error || 'Failed to set plan', severity: 'error' });
                }
              }}>Apply Plan To Selected</Button>
              <Typography variant="caption" color="text.secondary">Selected: {capSel.length}</Typography>
            </div>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell></TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Department</TableCell>
                  <TableCell>Today</TableCell>
                  <TableCell>Default</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {capRows.map(r=>(
                  <TableRow key={r.id}>
                    <TableCell><input type="checkbox" checked={capSel.includes(r.id)} onChange={e=> setCapSel(list=> e.target.checked ? list.concat(r.id) : list.filter(x=>x!==r.id))} /></TableCell>
                    <TableCell>{r.name}</TableCell>
                    <TableCell>{r.department}</TableCell>
                    <TableCell>
                      <Chip size="small" color={(r.opdRemaining??0)>0 ? 'success' : 'default'} label={`${r.opdRemaining??0} / ${r.opdCap??'-'}`} />
                    </TableCell>
                    <TableCell>{r.defaultDailyOpdCap ?? 20}</TableCell>
                  </TableRow>
                ))}
                {capRows.length===0 && (
                  <TableRow><TableCell colSpan={5}><Typography color="text.secondary">No data yet. Click Refresh.</Typography></TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent></Card>
        </Grid>
      )}
      {tab==='resources' && (
      <Grid item xs={12} md={10}>
        <Card><CardContent>
          <Typography variant="h6">Resources</Typography>
          <Grid container spacing={1} sx={{ my: 1 }}>
            <Grid item xs={6} md={3}><TextField label="Type" value={form.type} onChange={e=>setForm(v=>({...v,type:e.target.value}))} /></Grid>
            <Grid item xs={6} md={3}><TextField label="Subtype" value={form.subtype} onChange={e=>setForm(v=>({...v,subtype:e.target.value}))} /></Grid>
            <Grid item xs={6} md={3}>
              <div>
                <Typography variant="caption" color="text.secondary">Status</Typography>
                <select value={form.status} onChange={e=>setForm(v=>({...v,status:e.target.value}))} style={{ display:'block', width:'100%', padding:'10px', borderRadius:6, border:'1px solid rgba(0,0,0,0.23)' }}>
                  {statuses.map(s=><option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </Grid>
            <Grid item xs={6} md={3}><TextField label="Qty" type="number" value={form.quantity} onChange={e=>setForm(v=>({...v,quantity:Number(e.target.value)}))} /></Grid>
            {(form.type==='oxygen' || form.type==='ventilator') && (
              <Grid item xs={12}><TextField fullWidth label='Areas JSON [{"name":"O2 Room A","quantity":200}]' onChange={e=>setForm(v=>({...v, metadata: { ...(v.metadata||{}), areas: safeParse(e.target.value) }}))} /></Grid>
            )}
            <Grid item xs={12}><Button variant="contained" onClick={createResource}>Add Resource</Button></Grid>
          </Grid>
          <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom: 8 }}>
            <div>
              <Typography variant="caption" color="text.secondary">Bulk status</Typography>
              <select value={bulkStatus} onChange={e=>setBulkStatus(e.target.value)} style={{ padding:'8px', borderRadius:6, border:'1px solid rgba(0,0,0,0.23)' }}>
                <option value="">None</option>
                {statuses.map(s=><option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <Button disabled={!bulkStatus || selIds.length===0} onClick={applyBulk}>Apply</Button>
            <Typography variant="caption" color="text.secondary">Selected: {selIds.length}</Typography>
          </div>
          <Table size="small">
          <TableHead><TableRow>
            <TableCell></TableCell><TableCell>Type</TableCell><TableCell>Subtype</TableCell><TableCell>Status</TableCell><TableCell>Qty</TableCell><TableCell>Ward</TableCell><TableCell>Room</TableCell><TableCell>Bed #</TableCell><TableCell>Actions</TableCell>
          </TableRow></TableHead>
            <TableBody>
              {resources.map(r=>(
                <TableRow key={r._id}>
                  <TableCell><input type="checkbox" checked={selIds.includes(r._id)} onChange={e=> setSelIds(ids=> e.target.checked ? ids.concat(r._id) : ids.filter(x=>x!==r._id))} /></TableCell>
                <TableCell>{r.type}</TableCell><TableCell>{r.subtype}</TableCell>
                  <TableCell>
                  <select value={statuses.includes(r.status)?r.status:statuses[0]} onChange={e=>{ const v=e.target.value; if (statuses.includes(v)) updateResource(r._id, v); }} style={{ padding:'6px', borderRadius:6, border:'1px solid rgba(0,0,0,0.23)' }}>
                    {statuses.map(s=><option key={s} value={s}>{s}</option>)}
                  </select>
                  </TableCell>
                <TableCell>{r.quantity}</TableCell>
                <TableCell>{r?.metadata?.ward || '-'}</TableCell>
                <TableCell>{r?.metadata?.roomNo || '-'}</TableCell>
                <TableCell>{r?.metadata?.bedNumber || '-'}</TableCell>
                  <TableCell>
                    <IconButton title="Edit" onClick={()=>{ setEditRes(r); setAreas(Array.isArray(r?.metadata?.areas)? r.metadata.areas : []); }}><EditIcon /></IconButton>
                    <IconButton title="Delete" color="error" onClick={()=>deleteResource(r._id)}><DeleteIcon /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent></Card>
      </Grid>
      )}
      {tab==='patients' && (
      <Grid item xs={12} md={10}>
        <Card><CardContent>
          <Typography variant="h6">Patients</Typography>
          <Grid container spacing={1} sx={{ my: 1 }}>
            <Grid item xs={12} md={4}><TextField label="Name" fullWidth value={patientForm.name} onChange={e=>setPatientForm(v=>({...v,name:e.target.value}))} /></Grid>
            <Grid item xs={12} md={4}><TextField label="Email" fullWidth value={patientForm.email} onChange={e=>setPatientForm(v=>({...v,email:e.target.value}))} /></Grid>
            <Grid item xs={12} md={4}><Button fullWidth variant="contained" onClick={createPatient}>Create Patient</Button></Grid>
          </Grid>
          <Table size="small">
            <TableHead><TableRow>
              <TableCell>Name</TableCell><TableCell>Email</TableCell><TableCell>Actions</TableCell>
            </TableRow></TableHead>
            <TableBody>
              {patients.map(p=>(
                <TableRow key={p._id}>
                  <TableCell>{p.user?.name}</TableCell>
                  <TableCell>{p.user?.email}</TableCell>
                  <TableCell>
                    <IconButton title="History" onClick={()=>{ setFilters({ email: p.user?.email || '', doctorId: '', status: '' }); setTab('appointments'); loadAppointments(); }}><HistoryIcon /></IconButton>
                    <IconButton title="Delete" color="error" onClick={()=>deletePatient(p._id)}><DeleteIcon /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent></Card>
      </Grid>
      )}
      {tab==='doctors' && (
      <Grid item xs={12} md={10}>
        <Card><CardContent>
          <Typography variant="h6">Doctors</Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Department</TableCell>
                <TableCell>Unit/Room</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {doctors.map(d=>(
                <TableRow key={d.id}>
                  <TableCell>{d.name}</TableCell>
                  <TableCell>{d.department}</TableCell>
                  <TableCell>{[d.unit, d.room].filter(Boolean).join(' / ')}</TableCell>
                  <TableCell>
                    <IconButton title="History" onClick={()=>{ setFilters({ email: '', doctorId: d.id, status: '' }); setTab('appointments'); loadAppointments(); }}><HistoryIcon /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent></Card>
      </Grid>
      )}
      {tab==='appointments' && (
      <Grid item xs={12} md={10}>
        <Card><CardContent>
          <Typography variant="h6">Hospital Appointments</Typography>
          <Grid container spacing={1} sx={{ my: 1 }}>
            <Grid item xs={12}><TextField label="Filter by Email" fullWidth value={filters.email} onChange={e=>setFilters(v=>({...v,email:e.target.value}))} /></Grid>
            <Grid item xs={6}>
              <div>
                <Typography variant="caption" color="text.secondary">Doctor</Typography>
                <select value={filters.doctorId} onChange={e=>setFilters(v=>({...v,doctorId:e.target.value}))} style={{ display:'block', width:'100%', padding:'10px', borderRadius:6, border:'1px solid rgba(0,0,0,0.23)' }}>
                  <option value="">All</option>
                  {doctors.map(d => <option value={d.id} key={d.id}>{d.name} • {d.department}</option>)}
                </select>
              </div>
            </Grid>
            <Grid item xs={6}>
              <div>
                <Typography variant="caption" color="text.secondary">Status</Typography>
                <select value={filters.status} onChange={e=>setFilters(v=>({...v,status:e.target.value}))} style={{ display:'block', width:'100%', padding:'10px', borderRadius:6, border:'1px solid rgba(0,0,0,0.23)' }}>
                  <option value="">All</option>
                  <option value="queued">queued</option>
                  <option value="in_progress">in_progress</option>
                  <option value="completed">completed</option>
                  <option value="cancelled">cancelled</option>
                </select>
              </div>
            </Grid>
            <Grid item xs={6}><TextField fullWidth label="Search email/token" value={searchText} onChange={e=>{ setSearchText(e.target.value); setPage(1); }} /></Grid>
            <Grid item xs={6}><Button fullWidth variant="outlined" onClick={loadAppointments}>Load History</Button></Grid>
          </Grid>
          <List sx={{ maxHeight: 420, overflow: 'auto' }}>
            {pagedAppts.map(a=>(
              <ListItem key={a._id} divider button onClick={()=>setDetail(a)}>
                <ListItemText primary={`${new Date(a.createdAt).toLocaleString()} • Token ${a.token} • ${a.status}`} secondary={`${a.patientEmail} • Doctor ${a.doctor}`} />
                {a.priority==='emergency' && <Chip size="small" color="error" label="Emergency" />}
              </ListItem>
            ))}
            {appts.length===0 && <Typography color="text.secondary">No results. Tip: try selecting a Doctor and Status, or filter by Email.</Typography>}
          </List>
          <Pagination sx={{ mt: 1 }} page={page} onChange={(_e,v)=>setPage(v)} count={Math.max(1, Math.ceil(appts.filter(a => !searchText || a.patientEmail?.toLowerCase().includes(searchText.toLowerCase()) || `${a.token}`.includes(searchText)).length / pageSize))} />
        </CardContent></Card>
      </Grid>
      )}
      {tab==='createDoctor' && (
      <Grid item xs={12} md={8}>
        <Card><CardContent>
          <Typography variant="h6">Create Doctor</Typography>
          <Grid container spacing={1} sx={{ my: 1 }}>
            <Grid item xs={12}><TextField label="Name" fullWidth value={docForm.name} onChange={e=>setDocForm(v=>({...v,name:e.target.value}))}/></Grid>
            <Grid item xs={12}><TextField label="Email" fullWidth value={docForm.email} onChange={e=>setDocForm(v=>({...v,email:e.target.value}))}/></Grid>
            <Grid item xs={12}>
              <div>
                <Typography variant="caption" color="text.secondary">Department</Typography>
                <select value={docForm.department} onChange={e=>setDocForm(v=>({...v,department:e.target.value}))} style={{ display:'block', width:'100%', padding:'10px', borderRadius:6, border:'1px solid rgba(0,0,0,0.23)' }}>
                  <option value=""></option>
                  {DEPARTMENTS.map(d => <option value={d} key={d}>{d}</option>)}
                </select>
              </div>
            </Grid>
            <Grid item xs={12}><TextField label="Specialty" fullWidth value={docForm.specialty} onChange={e=>setDocForm(v=>({...v,specialty:e.target.value}))}/></Grid>
            <Grid item xs={12}><TextField label="Education" fullWidth value={docForm.education} onChange={e=>setDocForm(v=>({...v,education:e.target.value}))}/></Grid>
            <Grid item xs={12}><TextField label="Password" type="password" fullWidth value={docForm.password||''} onChange={e=>setDocForm(v=>({...v,password:e.target.value}))}/></Grid>
            <Grid item xs={12}><Button variant="contained" onClick={createDoctor}>Create Doctor</Button></Grid>
          </Grid>
        </CardContent></Card>
      </Grid>
      )}
      <Dialog open={!!editRes} onClose={()=>setEditRes(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Resource</DialogTitle>
        <DialogContent dividers>
          {editRes && (
            <>
              <TextField fullWidth label="Quantity" type="number" value={editRes.quantity} onChange={e=>setEditRes(r=>({ ...r, quantity: Number(e.target.value) }))} sx={{ my: 1 }} />
              <div style={{ marginTop: 8 }}>
                <Typography variant="caption" color="text.secondary">Status</Typography>
                <select value={editRes.status} onChange={e=>setEditRes(r=>({ ...r, status: e.target.value }))} style={{ display:'block', width:'100%', padding:'10px', borderRadius:6, border:'1px solid rgba(0,0,0,0.23)' }}>
                  {statuses.map(s=><option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              {editRes.type==='bed' && (
                <>
                  <TextField fullWidth sx={{ my: 1 }} label="Ward" value={editRes?.metadata?.ward||''} onChange={e=>setEditRes(r=>({ ...r, metadata: { ...(r.metadata||{}), ward: e.target.value } }))} />
                  <TextField fullWidth sx={{ my: 1 }} label="Room No" value={editRes?.metadata?.roomNo||''} onChange={e=>setEditRes(r=>({ ...r, metadata: { ...(r.metadata||{}), roomNo: e.target.value } }))} />
                  <TextField fullWidth sx={{ my: 1 }} label="Bed Number" value={editRes?.metadata?.bedNumber||''} onChange={e=>setEditRes(r=>({ ...r, metadata: { ...(r.metadata||{}), bedNumber: e.target.value } }))} />
                  {editRes.status==='occupied' && (
                    <>
                      <Typography variant="subtitle2" sx={{ mt: 1 }}>Assign To</Typography>
                      <TextField fullWidth sx={{ my: 0.5 }} label="Patient Name" value={editRes?.metadata?.assignedTo?.name||''} onChange={e=>setEditRes(r=>({ ...r, metadata: { ...(r.metadata||{}), assignedTo: { ...(r.metadata?.assignedTo||{}), name: e.target.value } } }))} />
                      <TextField fullWidth sx={{ my: 0.5 }} label="Patient Email" value={editRes?.metadata?.assignedTo?.email||''} onChange={e=>setEditRes(r=>({ ...r, metadata: { ...(r.metadata||{}), assignedTo: { ...(r.metadata?.assignedTo||{}), email: e.target.value } } }))} />
                      <TextField fullWidth sx={{ my: 0.5 }} label="Patient Age" type="number" value={editRes?.metadata?.assignedTo?.age??''} onChange={e=>setEditRes(r=>({ ...r, metadata: { ...(r.metadata||{}), assignedTo: { ...(r.metadata?.assignedTo||{}), age: Number(e.target.value) } } }))} />
                      <TextField fullWidth sx={{ my: 0.5 }} label="Doctor" value={editRes?.metadata?.assignedTo?.doctor||''} onChange={e=>setEditRes(r=>({ ...r, metadata: { ...(r.metadata||{}), assignedTo: { ...(r.metadata?.assignedTo||{}), doctor: e.target.value } } }))} />
                    </>
                  )}
                </>
              )}
              {(editRes.type==='oxygen' || editRes.type==='ventilator') && (
                <>
                  <Typography sx={{ mt: 1, mb: 0.5 }}>Areas</Typography>
                  {areas.map((a, idx)=>(
                    <div key={idx} style={{ display:'flex', gap:8, marginBottom: 8 }}>
                      <TextField label="Name" value={a.name||''} onChange={e=>setAreas(arr=>arr.map((x,i)=> i===idx ? { ...x, name: e.target.value } : x))} />
                      <TextField label="Quantity" type="number" value={a.quantity??''} onChange={e=>setAreas(arr=>arr.map((x,i)=> i===idx ? { ...x, quantity: Number(e.target.value) } : x))} />
                      <Button color="error" onClick={()=>setAreas(arr=>arr.filter((_,i)=>i!==idx))}>Remove</Button>
                    </div>
                  ))}
                  <Button onClick={()=>setAreas(arr=>arr.concat({ name:'', quantity:0 }))}>Add Area</Button>
                </>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={()=>setEditRes(null)}>Cancel</Button>
          <Button variant="contained" onClick={async ()=>{
            const payload = { status: editRes.status, quantity: editRes.quantity, metadata: { ...(editRes.metadata||{}), areas } };
            if (editRes.type!=='oxygen' && editRes.type!=='ventilator') delete payload.metadata.areas;
            await api.put(`/api/admin/resources/${editRes._id}`, payload);
            setEditRes(null); load();
          }}>Save</Button>
        </DialogActions>
      </Dialog>
      {tab==='users' && (
      <Grid item xs={12} md={10}>
        <Card><CardContent>
          <Typography variant="h6">Users</Typography>
          <Table size="small">
            <TableHead><TableRow><TableCell>Name</TableCell><TableCell>Email</TableCell><TableCell>Role</TableCell><TableCell>Actions</TableCell></TableRow></TableHead>
            <TableBody>
              {users.map(u=>(
                <TableRow key={u._id || u.id}>
                  <TableCell>{u.name}</TableCell><TableCell>{u.email}</TableCell><TableCell>{u.role}</TableCell>
                  <TableCell>
                    <IconButton title="Edit profile" onClick={()=>setEditUser({ ...u })}><EditIcon /></IconButton>
                    <IconButton title="Reset password" onClick={()=>resetPassword(u._id || u.id)}><LockResetIcon /></IconButton>
                    <IconButton title="View history" onClick={()=>{ setFilters({ email: u.email, doctorId: '', status: '' }); setTab('appointments'); loadAppointments(); }}><HistoryIcon /></IconButton>
                    <IconButton title="Delete" color="error" onClick={()=>removeUser(u._id || u.id)}><DeleteIcon /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent></Card>
      </Grid>
      )}
      <Dialog open={!!editUser} onClose={()=>setEditUser(null)} maxWidth="md" fullWidth>
        <DialogTitle>Edit User</DialogTitle>
        <DialogContent dividers>
          {editUser && (
            <>
              <TextField fullWidth sx={{ my: 1 }} label="Name" value={editUser.name} onChange={e=>setEditUser(u=>({ ...u, name: e.target.value }))} />
              <TextField fullWidth sx={{ my: 1 }} label="Email" value={editUser.email} onChange={e=>setEditUser(u=>({ ...u, email: e.target.value }))} />
              <Typography variant="caption" color="text.secondary">Role</Typography>
              <select value={editUser.role} onChange={e=>setEditUser(u=>({ ...u, role: e.target.value }))} style={{ display:'block', width:'100%', padding:'10px', borderRadius:6, border:'1px solid rgba(0,0,0,0.23)' }}>
                <option value="admin">admin</option>
                <option value="doctor">doctor</option>
                <option value="patient">patient</option>
              </select>
              <div style={{ marginTop: 12 }}>
                <Button size="small" onClick={async ()=>{
                  const r = await api.get(`/api/admin/users/${editUser._id || editUser.id}/full-profile`);
                  setEditUser(u=>({ ...u, __profile: r.data }));
                }}>Load Role Profile</Button>
              </div>
              {!!editUser.__profile && editUser.role==='doctor' && (
                <div style={{ marginTop: 8 }}>
                  <Typography variant="subtitle2">Doctor Profile</Typography>
                  <div style={{ margin: '8px 0' }}>
                    <Typography variant="caption" color="text.secondary">Department</Typography>
                    <select value={editUser.__profile?.doctor?.department||''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, doctor: { ...(u.__profile?.doctor||{}), department: e.target.value } } }))} style={{ display:'block', width:'100%', padding:'10px', borderRadius:6, border:'1px solid rgba(0,0,0,0.23)' }}>
                      <option value=""></option>
                      {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                  <TextField fullWidth sx={{ my: 1 }} label="Specialty" value={editUser.__profile?.doctor?.specialty||''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, doctor: { ...(u.__profile?.doctor||{}), specialty: e.target.value } } }))} />
                  <TextField fullWidth sx={{ my: 1 }} label="Unit" value={editUser.__profile?.doctor?.unit||''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, doctor: { ...(u.__profile?.doctor||{}), unit: e.target.value } } }))} />
                  <TextField fullWidth sx={{ my: 1 }} label="Room" value={editUser.__profile?.doctor?.room||''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, doctor: { ...(u.__profile?.doctor||{}), room: e.target.value } } }))} />
                  <TextField fullWidth sx={{ my: 1 }} label="Education (summary)" value={editUser.__profile?.doctor?.education||''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, doctor: { ...(u.__profile?.doctor||{}), education: e.target.value } } }))} />
                  <Typography variant="subtitle2" sx={{ mt: 1 }}>Education Details</Typography>
                  {(editUser.__profile?.doctor?.educationItems||[]).map((ed, idx)=>(
                    <div key={idx} style={{ display:'flex', gap:8, marginBottom: 8 }}>
                      <TextField label="Degree" value={ed.degree||''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, doctor: { ...(u.__profile?.doctor||{}), educationItems: (u.__profile?.doctor?.educationItems||[]).map((x,i)=> i===idx ? { ...x, degree: e.target.value } : x) } } }))} />
                      <TextField label="Years" type="number" value={ed.years??''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, doctor: { ...(u.__profile?.doctor||{}), educationItems: (u.__profile?.doctor?.educationItems||[]).map((x,i)=> i===idx ? { ...x, years: Number(e.target.value) } : x) } } }))} />
                      <TextField label="Institution" value={ed.institution||''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, doctor: { ...(u.__profile?.doctor||{}), educationItems: (u.__profile?.doctor?.educationItems||[]).map((x,i)=> i===idx ? { ...x, institution: e.target.value } : x) } } }))} />
                      <Button color="error" onClick={()=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, doctor: { ...(u.__profile?.doctor||{}), educationItems: (u.__profile?.doctor?.educationItems||[]).filter((_,i)=>i!==idx) } } }))}>Remove</Button>
                    </div>
                  ))}
                  <Button onClick={()=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, doctor: { ...(u.__profile?.doctor||{}), educationItems: [ ...(u.__profile?.doctor?.educationItems||[]), { degree:'', years:0, institution:'' } ] } } }))}>Add Education</Button>
                  <div style={{ display:'flex', gap:8, marginTop: 8 }}>
                    <TextField label="Work Start" value={editUser.__profile?.doctor?.workingHours?.start||''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, doctor: { ...(u.__profile?.doctor||{}), workingHours: { ...(u.__profile?.doctor?.workingHours||{}), start: e.target.value } } } }))} />
                    <TextField label="Work End" value={editUser.__profile?.doctor?.workingHours?.end||''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, doctor: { ...(u.__profile?.doctor||{}), workingHours: { ...(u.__profile?.doctor?.workingHours||{}), end: e.target.value } } } }))} />
                  </div>
                </div>
              )}
              {!!editUser.__profile && editUser.role==='patient' && (
                <div style={{ marginTop: 8 }}>
                  <Typography variant="subtitle2">Patient Profile</Typography>
                  <div style={{ display:'flex', gap:8 }}>
                    <TextField label="Age" type="number" value={editUser.__profile?.patient?.age??''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, patient: { ...(u.__profile?.patient||{}), age: Number(e.target.value) } } }))} />
                    <TextField label="Gender" value={editUser.__profile?.patient?.gender||''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, patient: { ...(u.__profile?.patient||{}), gender: e.target.value } } }))} />
                  </div>
                  <TextField fullWidth sx={{ my: 1 }} label="Phone" value={editUser.__profile?.patient?.phone||''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, patient: { ...(u.__profile?.patient||{}), phone: e.target.value } } }))} />
                  <TextField fullWidth sx={{ my: 1 }} label="Address" value={editUser.__profile?.patient?.address||''} onChange={e=>setEditUser(u=>({ ...u, __profile: { ...u.__profile, patient: { ...(u.__profile?.patient||{}), address: e.target.value } } }))} />
                </div>
              )}
              {!!editUser.__profile && (
                <div style={{ marginTop: 12 }}>
                  <Typography variant="subtitle2">Recent History</Typography>
                  <Button size="small" onClick={async ()=>{
                    if (editUser.role==='doctor') {
                      const dId = editUser.__profile?.doctor?._id || editUser.__profile?.doctor?.id;
                      const hist = await api.get(`/api/admin/appointments?doctorId=${dId}`);
                      setEditUser(u=>({ ...u, __history: hist.data.slice(0,20) }));
                    } else if (editUser.role==='patient') {
                      const email = editUser.email;
                      const hist = await api.get(`/api/admin/appointments?email=${encodeURIComponent(email)}`);
                      setEditUser(u=>({ ...u, __history: hist.data.slice(0,20) }));
                    }
                  }}>Load History</Button>
                  <List dense sx={{ maxHeight: 200, overflow: 'auto' }}>
                    {(editUser.__history||[]).map(h=>(
                      <ListItem key={h._id}>
                        <ListItemText primary={`${new Date(h.createdAt).toLocaleString()} • ${h.status}`} secondary={`Token ${h.token} • ${h.patientEmail} • Doctor ${h.doctor}`} />
                      </ListItem>
                    ))}
                  </List>
                </div>
              )}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={()=>setEditUser(null)}>Cancel</Button>
          <Button variant="contained" onClick={async ()=>{
            if (!editUser) return;
            const id = editUser._id || editUser.id;
            const r = await api.put(`/api/admin/users/${id}/profile`, { name: editUser.name, email: editUser.email, role: editUser.role });
            setUsers(list => list.map(u => (u._id||u.id)===id ? { ...(u._id ? { _id:u._id } : { id:u.id }), ...r.data } : u));
            setToast({ open: true, msg: 'User updated', severity: 'success' });
            if (editUser.__profile) {
              if (editUser.role==='doctor') {
                await api.put(`/api/admin/doctors/by-user/${id}`, { ...editUser.__profile.doctor });
              }
              if (editUser.role==='patient') {
                await api.put(`/api/admin/patients/by-user/${id}`, { ...editUser.__profile.patient, name: editUser.name });
              }
            }
            setEditUser(null);
          }}>Save</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!pwdUser} onClose={()=>setPwdUser(null)}>
        <DialogTitle>Reset Password</DialogTitle>
        <DialogContent>
          <TextField fullWidth label="New Password" type="password" value={pwd} onChange={e=>setPwd(e.target.value)} sx={{ mt: 1 }} />
          <Typography variant="caption" color="text.secondary">Leave blank to use default Reset@123.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={()=>setPwdUser(null)}>Cancel</Button>
          <Button variant="contained" onClick={savePassword}>Save</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!detail} onClose={()=>setDetail(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Appointment Details</DialogTitle>
        <DialogContent dividers>
          {detail && (
            <>
              <Typography color="text.secondary">{new Date(detail.createdAt).toLocaleString()} • Token {detail.token}</Typography>
              <Typography>Patient: {detail.patientEmail}</Typography>
              <Typography>Doctor: {detail.doctor}</Typography>
              <div style={{ marginTop: 8 }}>
                <Typography variant="caption" color="text.secondary">Status</Typography>
                <select
                  value={detail.status}
                  onChange={async e=>{
                    const nv = e.target.value;
                    const r = await api.put(`/api/admin/appointments/${detail._id}/status`, { status: nv });
                    setDetail(r.data);
                    setAppts(list => list.map(x => x._id===detail._id ? r.data : x));
                    setToast({ open: true, msg: 'Status updated', severity: 'success' });
                  }}
                  style={{ display:'block', width:'100%', padding:'10px', borderRadius:6, border:'1px solid rgba(0,0,0,0.23)' }}
                >
                  <option value="queued">queued</option>
                  <option value="in_progress">in_progress</option>
                  <option value="completed">completed</option>
                  <option value="cancelled">cancelled</option>
                </select>
              </div>
              <Typography>Priority: {detail.priority}</Typography>
              <Typography>Started: {detail.startedAt?new Date(detail.startedAt).toLocaleString():'—'}</Typography>
              <Typography>Ended: {detail.endedAt?new Date(detail.endedAt).toLocaleString():'—'}</Typography>
              <Typography>Duration: {detail.durationMin||'—'} min</Typography>
              {(detail.rxMeds||detail.rxDosage||detail.rxDuration||detail.rxNotes) ? (
                <div style={{ marginTop: 8 }}>
                  <Typography>Rx</Typography>
                  <TextField fullWidth multiline minRows={3} value={`Meds: ${detail.rxMeds||'-'}\nDosage: ${detail.rxDosage||'-'}\nDuration: ${detail.rxDuration||'-'}\nNotes: ${detail.rxNotes||'-'}`} />
                </div>
              ) : null}
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button color="error" onClick={async ()=>{
            await api.delete(`/api/admin/appointments/${detail._id}`);
            setAppts(list => list.filter(x=>x._id!==detail._id));
            setDetail(null);
            setToast({ open: true, msg: 'Appointment deleted', severity: 'success' });
          }}>Delete</Button>
          <Button onClick={()=>setDetail(null)}>Close</Button>
        </DialogActions>
      </Dialog>
      <Snackbar open={toast.open} autoHideDuration={4000} onClose={()=>setToast(t=>({ ...t, open:false }))} anchorOrigin={{ vertical:'bottom', horizontal:'center' }}>
        <Alert onClose={()=>setToast(t=>({ ...t, open:false }))} severity={toast.severity} sx={{ width: '100%' }}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </Grid>
  );
}

function safeParse(v) {
  try { return JSON.parse(v); } catch { return []; }
}
