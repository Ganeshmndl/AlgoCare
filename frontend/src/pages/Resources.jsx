import { useEffect, useState } from 'react';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import Button from '@mui/material/Button';
import { BedDouble } from 'lucide-react';
import TextField from '@mui/material/TextField';
import api from '../lib/api.js';
import { getSocket } from '../lib/socket.js';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getStoredAuth } from '../lib/auth.js';

export default function Resources() {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('beds');
  const [bedFilter, setBedFilter] = useState('All');
  const [wardFilter, setWardFilter] = useState('All');
  const location = useLocation();
  const nav = useNavigate();
  useEffect(()=>{
    const refresh = async () => {
      const pub = await api.get('/api/resources');
      const shaped = pub.data || {};
      // If admin, fetch IDs so we can edit distributions
      try {
        const { user } = getStoredAuth();
        if (user?.role === 'admin') {
          const adm = await api.get('/api/admin/resources');
          const oxy = adm.data.find(x=>x.type==='oxygen');
          const vent = adm.data.find(x=>x.type==='ventilator');
          shaped.__oxygenId = oxy?._id;
          shaped.__ventId = vent?._id;
        }
      } catch {}
      setData(shaped);
    };
    refresh();
    const s = getSocket();
    s.on('resources:dirty', refresh);
    const params = new URLSearchParams(location.search);
    const t = params.get('tab');
    if (t) setTab(t);
    return ()=>{ s.off('resources:dirty', refresh); };
  },[location.search]);
  const beds = (data?.beds||[]);
  const subtypes = ['All','ICU','Emergency','General'];
  const [statusFilter, setStatusFilter] = useState('All');
  const filteredBeds = beds
    .filter(b => bedFilter==='All' || b.subtype===bedFilter)
    .filter(b => wardFilter==='All' || (b.ward || 'All')===wardFilter)
    .filter(b => statusFilter==='All' || b.status===statusFilter.toLowerCase());
  const sortedBeds = [...filteredBeds].sort((a,b)=> (Number(a.roomNo)||0) - (Number(b.roomNo)||0));
  const countBy = (sub)=>beds.filter(b=>b.subtype===sub && b.status==='available').length;
  const [open, setOpen] = useState(false);
  const [activeBed, setActiveBed] = useState(null);
  const { user } = getStoredAuth();
  const colorForStatus = (s) => s==='available' ? 'success' : s==='occupied' ? 'warning' : 'default';
  const [timelineFilter, setTimelineFilter] = useState('all');
  const updateStatus = async (next) => {
    if (!activeBed) return;
    await api.put(`/api/admin/resources/${activeBed.id}`, { status: next });
    const r = await api.get('/api/resources');
    setData(r.data);
    const found = r.data.beds.find(b=>b.id===activeBed.id);
    setActiveBed(found || null);
  };
  // Admin editing for oxygen/ventilators distribution
  const [editDist, setEditDist] = useState({ type: null, areas: [] });
  const startEdit = (type) => {
    const src = type==='oxygen' ? data?.oxygen : data?.ventilators;
    setEditDist({ type, areas: (src?.metadata?.areas || []).map(a=>({ ...a })) });
  };
  const saveEdit = async () => {
    try {
      const id = editDist.type==='oxygen' ? data.__oxygenId : data.__ventId;
      if (!id) return setEditDist({ type:null, areas:[] });
      await api.put(`/api/admin/resources/${id}`, { metadata: { ...(editDist.type==='oxygen'?{ unit: data?.oxygen?.unit || 'L' } : { unit: 'units' }), areas: editDist.areas } });
      const r = await api.get('/api/resources');
      setData({ ...r.data, __oxygenId: data.__oxygenId, __ventId: data.__ventId });
    } finally {
      setEditDist({ type:null, areas:[] });
    }
  };

  return (
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <Card><CardContent>
          <Typography variant="h5" gutterBottom>Resources</Typography>
          <Typography color="text.secondary" sx={{ mb: 1 }}>Read-only public view of live hospital resources.</Typography>
          <Tabs value={tab} onChange={(_e,v)=>{ setTab(v); nav(`/resources?tab=${v}`); }} sx={{ mt: 1 }}>
            <Tab value="beds" label="Beds" />
            <Tab value="oxygen" label="Oxygen" />
            <Tab value="ventilators" label="Ventilators" />
          </Tabs>
        </CardContent></Card>
      </Grid>
      {tab==='beds' && (
      <Grid item xs={12}>
        <Card><CardContent>
          <Typography variant="h6" gutterBottom sx={{ display:'flex', alignItems:'center', gap:1 }}><BedDouble size={18} /> Beds</Typography>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom: 8 }}>
            {subtypes.map(s=>(
              <Chip key={s} label={`${s}${s!=='All' ? ` · ${countBy(s)} avail` : ''}`} color={bedFilter===s?'primary':'default'} onClick={()=>setBedFilter(s)} />
            ))}
            <Chip label={`Total · ${beds.filter(b=>b.status==='available').length} avail`} />
          </div>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom: 8 }}>
            {['All','Available','Occupied','Maintenance'].map(s=>(
              <Chip key={s} label={`${s}`} color={statusFilter===s?'primary':'default'} onClick={()=>setStatusFilter(s)} />
            ))}
          </div>
          {(() => {
            const wards = Array.from(new Set(beds.map(b => b.ward || 'Unknown'))).sort();
            return (
              <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom: 8 }}>
                <Chip label="All Wards" color={wardFilter==='All'?'primary':'default'} onClick={()=>setWardFilter('All')} />
                {wards.map(w => (
                  <Chip key={w} label={w} color={wardFilter===w?'primary':'default'} onClick={()=>setWardFilter(w)} />
                ))}
              </div>
            );
          })()}
          <Typography variant="caption" color="text.secondary" sx={{ display:'block', mb: 1 }}>Sorted by Room number for quick lookup.</Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Bed #</TableCell>
                <TableCell>Ward</TableCell>
                <TableCell>Subtype</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Room</TableCell>
                <TableCell>O₂</TableCell>
                <TableCell>Vent</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              <AnimatePresence initial={false}>
                {sortedBeds.map((b,i)=>(
                  <TableRow
                    key={`${b.ward}-${b.bedNumber}-${i}`}
                    component={motion.tr}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    onClick={()=>{ setActiveBed(b); setOpen(true); }}
                    style={{ cursor:'pointer' }}
                  >
                    <TableCell>{b.bedNumber ?? i+1}</TableCell>
                    <TableCell>{b.ward || '-'}</TableCell>
                    <TableCell>{b.subtype}</TableCell>
                    <TableCell><Chip size="small" color={colorForStatus(b.status)} label={b.status} /></TableCell>
                    <TableCell>{b.roomNo ?? '-'}</TableCell>
                    <TableCell>{b.oxygenLine ? 'Yes' : 'No'}</TableCell>
                    <TableCell>{b.ventilatorAttached ? 'Yes' : 'No'}</TableCell>
                  </TableRow>
                ))}
              </AnimatePresence>
            </TableBody>
          </Table>
        </CardContent></Card>
      </Grid>
      )}
      {tab==='oxygen' && (
      <Grid item xs={12} md={8}>
        <Card><CardContent>
          <Typography variant="h6" gutterBottom>Oxygen</Typography>
          <Typography color="text.secondary">Total: {data?.oxygen?.quantity ?? '-'} {data?.oxygen?.unit ?? ''}</Typography>
          {data?.oxygen?.updatedAt && <Typography color="text.secondary">Last updated: {new Date(data.oxygen.updatedAt).toLocaleString()}</Typography>}
          {Array.isArray(data?.oxygen?.metadata?.areas) && data.oxygen.metadata.areas.length>0 && (
            <>
              <Typography variant="subtitle2" sx={{ mt: 2 }}>Distribution</Typography>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginTop: 6 }}>
                {data.oxygen.metadata.areas.map((a, idx)=>(
                  <Chip key={idx} label={`${a.name || `Area ${idx+1}`}: ${a.quantity ?? '-'} ${data?.oxygen?.unit || ''}`} />
                ))}
              </div>
            </>
          )}
          {user?.role==='admin' && data?.__oxygenId && (
            <div style={{ marginTop: 8 }}>
              <Button size="small" variant="outlined" onClick={()=>startEdit('oxygen')}>Edit Distribution</Button>
            </div>
          )}
        </CardContent></Card>
      </Grid>
      )}
      {tab==='ventilators' && (
      <Grid item xs={12} md={8}>
        <Card><CardContent>
          <Typography variant="h6" gutterBottom>Ventilators</Typography>
          <Typography color="text.secondary">Total Units: {data?.ventilators?.quantity ?? '-'}</Typography>
          {data?.ventilators?.unit && <Typography color="text.secondary">Unit: {data.ventilators.unit}</Typography>}
          {data?.ventilators?.updatedAt && <Typography color="text.secondary">Last updated: {new Date(data.ventilators.updatedAt).toLocaleString()}</Typography>}
          {Array.isArray(data?.ventilators?.metadata?.areas) && data.ventilators.metadata.areas.length>0 && (
            <>
              <Typography variant="subtitle2" sx={{ mt: 2 }}>Distribution</Typography>
              <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginTop: 6 }}>
                {data.ventilators.metadata.areas.map((a, idx)=>(
                  <Chip key={idx} label={`${a.name || `Area ${idx+1}`}: ${a.quantity ?? '-'} units`} />
                ))}
              </div>
            </>
          )}
          {user?.role==='admin' && data?.__ventId && (
            <div style={{ marginTop: 8 }}>
              <Button size="small" variant="outlined" onClick={()=>startEdit('ventilators')}>Edit Distribution</Button>
            </div>
          )}
        </CardContent></Card>
      </Grid>
      )}
      <Dialog open={!!editDist.type} onClose={()=>setEditDist({ type:null, areas:[] })} maxWidth="sm" fullWidth>
        <DialogTitle>{editDist.type==='oxygen' ? 'Edit Oxygen Distribution' : 'Edit Ventilators Distribution'}</DialogTitle>
        <DialogContent dividers>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {editDist.areas.map((a, idx)=>(
              <div key={idx} style={{ display:'flex', gap:8 }}>
                <TextField label="Area / Room" value={a.name||''} onChange={e=>{
                  const v = e.target.value; setEditDist(s=>({ ...s, areas: s.areas.map((x,i)=> i===idx ? { ...x, name: v } : x) }));
                }} />
                <TextField type="number" label="Quantity" value={a.quantity??''} onChange={e=>{
                  const v = e.target.value; setEditDist(s=>({ ...s, areas: s.areas.map((x,i)=> i===idx ? { ...x, quantity: v===''? '' : Number(v) } : x) }));
                }} />
                <Button color="error" onClick={()=>setEditDist(s=>({ ...s, areas: s.areas.filter((_,i)=>i!==idx) }))}>Remove</Button>
              </div>
            ))}
            <Button onClick={()=>setEditDist(s=>({ ...s, areas: [...s.areas, { name:'', quantity:0 }] }))}>Add Area</Button>
            <div style={{ display:'flex', gap:8, marginTop: 8 }}>
              <Button variant="contained" onClick={saveEdit}>Save</Button>
              <Button onClick={()=>setEditDist({ type:null, areas:[] })}>Cancel</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={open} onClose={()=>setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Bed Details</DialogTitle>
        <DialogContent dividers>
          {activeBed && (
            <>
              <Typography color="text.secondary" sx={{ mb: 1 }}>
                Bed #{activeBed.bedNumber ?? '-'} • Ward {activeBed.ward || '-'} • {activeBed.subtype}
              </Typography>
              <Typography>Status: {activeBed.status}</Typography>
              <Typography sx={{ mt: 1 }}>Room: {activeBed.roomNo ?? '-'}</Typography>
              {user?.role==='admin' && (
                <div style={{ display:'flex', gap:8, marginTop: 8 }}>
                  <Button variant="outlined" onClick={()=>updateStatus('available')}>Mark Available</Button>
                  <Button variant="outlined" color="warning" onClick={()=>updateStatus('occupied')}>Mark Occupied</Button>
                  <Button variant="outlined" color="error" onClick={()=>updateStatus('maintenance')}>Maintenance</Button>
                </div>
              )}
              {user?.role==='admin' && activeBed && (
                <div style={{ display:'flex', gap:8, marginTop: 8, alignItems:'center', flexWrap:'wrap' }}>
                  <Chip
                    label={`O₂ line: ${activeBed.oxygenLine ? 'Yes' : 'No'}`}
                    onClick={async ()=>{
                      const next = !activeBed.oxygenLine;
                      await api.put(`/api/admin/resources/${activeBed.id}`, { metadata: { oxygenLine: next } });
                      const r = await api.get('/api/resources'); setData(r.data);
                      const found = r.data.beds.find(b=>b.id===activeBed.id); setActiveBed(found||null);
                    }}
                    color={activeBed.oxygenLine ? 'success' : 'default'}
                  />
                  <Chip
                    label={`Ventilator: ${activeBed.ventilatorAttached ? 'Yes' : 'No'}`}
                    onClick={async ()=>{
                      const next = !activeBed.ventilatorAttached;
                      await api.put(`/api/admin/resources/${activeBed.id}`, { metadata: { ventilatorAttached: next } });
                      const r = await api.get('/api/resources'); setData(r.data);
                      const found = r.data.beds.find(b=>b.id===activeBed.id); setActiveBed(found||null);
                    }}
                    color={activeBed.ventilatorAttached ? 'success' : 'default'}
                  />
                </div>
              )}
              {user?.role==='admin' && activeBed && (
                <div style={{ display:'flex', gap:8, marginTop: 8, alignItems:'flex-end', flexWrap:'wrap' }}>
                  <TextField
                    label="Oxygen Tank"
                    type="text"
                    value={activeBed.oxygenTank ?? ''}
                    onChange={e=>setActiveBed(b=>({ ...(b||{}), oxygenTank: e.target.value }))}
                  />
                  <TextField
                    label="Flow Rate (L/min)"
                    type="number"
                    value={activeBed.oxygenFlowRate ?? ''}
                    onChange={e=>setActiveBed(b=>({ ...(b||{}), oxygenFlowRate: e.target.value==='' ? '' : Number(e.target.value) }))}
                  />
                  <TextField
                    label="Oxygen Port #"
                    type="text"
                    value={activeBed.oxygenPort ?? ''}
                    onChange={e=>setActiveBed(b=>({ ...(b||{}), oxygenPort: e.target.value }))}
                  />
                  <Button variant="contained" onClick={async ()=>{
                    await api.put(`/api/admin/resources/${activeBed.id}`, {
                      metadata: {
                        oxygenTank: activeBed.oxygenTank ?? null,
                        oxygenFlowRate: activeBed.oxygenFlowRate=== '' ? null : (activeBed.oxygenFlowRate ?? null),
                        oxygenPort: activeBed.oxygenPort ?? null
                      }
                    });
                    const r = await api.get('/api/resources'); setData(r.data);
                    const found = r.data.beds.find(b=>b.id===activeBed.id); setActiveBed(found||null);
                  }}>Save O₂ Settings</Button>
                </div>
              )}
          {activeBed.assignedTo && (
            <>
              <Typography sx={{ mt: 1 }}>Assigned To</Typography>
              <Typography color="text.secondary">Name: {activeBed.assignedTo.name || '-'}</Typography>
              <Typography color="text.secondary">Email: {activeBed.assignedTo.email || '-'}</Typography>
              <Typography color="text.secondary">Age: {activeBed.assignedTo.age ?? '-'}</Typography>
              <Typography color="text.secondary">Doctor: {activeBed.assignedTo.doctor || '-'}</Typography>
            </>
          )}
              {Array.isArray(activeBed.history) && activeBed.history.length>0 && (
                <>
                  <Typography variant="subtitle2" sx={{ mt: 2 }}>History</Typography>
                  <div style={{ display:'flex', gap:8, marginTop: 6, flexWrap:'wrap' }}>
                    {['all','available','occupied','maintenance'].map(s=>(
                      <Chip key={s} label={s} color={timelineFilter===s?'primary':'default'} onClick={()=>setTimelineFilter(s)} />
                    ))}
                  </div>
                  <div style={{ marginTop: 8 }}>
                    {Object.entries(
                      activeBed.history
                        .filter(h=> timelineFilter==='all' ? true : h.status===timelineFilter)
                        .reduce((acc,h)=>{ const d=new Date(h.at).toLocaleDateString(); (acc[d] ||= []).push(h); return acc; }, {})
                    ).sort((a,b)=> new Date(b[0]) - new Date(a[0])).map(([d, items])=>(
                      <div key={d} style={{ marginBottom: 8 }}>
                        <Typography sx={{ fontSize: 13, color:'text.secondary', mb: 0.5 }}>{d}</Typography>
                        <ul style={{ paddingLeft: 16, margin: 0 }}>
                          {items.sort((a,b)=> new Date(b.at)-new Date(a.at)).map((h,i)=>(
                            <li key={i}><Typography color="text.secondary">{new Date(h.at).toLocaleTimeString()} • {h.status}</Typography></li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </>
              )}
              
            </>
          )}
        </DialogContent>
      </Dialog>
    </Grid>
  );
}
