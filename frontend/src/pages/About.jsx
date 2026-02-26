import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import ScheduleIcon from '@mui/icons-material/Schedule';
import SensorsIcon from '@mui/icons-material/Sensors';

export default function About() {
  return (
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <Card><CardContent>
          <Typography variant="h5" gutterBottom>About AlgoCare</Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            We build real-time, patient-first hospital operations software that reduces waiting time and surfaces critical resources instantly.
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <Card><CardContent>
                <Typography variant="subtitle1" sx={{ display:'flex', gap:1, alignItems:'center' }}><LocalHospitalIcon fontSize="small" /> Live OPD</Typography>
                <Typography color="text.secondary">Tokenized queues with ETAs and emergency triage.</Typography>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card><CardContent>
                <Typography variant="subtitle1" sx={{ display:'flex', gap:1, alignItems:'center' }}><SensorsIcon fontSize="small" /> Resources</Typography>
                <Typography color="text.secondary">Beds, oxygen, ventilators — always visible, always current.</Typography>
              </CardContent></Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Card><CardContent>
                <Typography variant="subtitle1" sx={{ display:'flex', gap:1, alignItems:'center' }}><ScheduleIcon fontSize="small" /> Efficiency</Typography>
                <Typography color="text.secondary">Data-driven averages for reliable wait-time estimates.</Typography>
              </CardContent></Card>
            </Grid>
          </Grid>
        </CardContent></Card>
      </Grid>
    </Grid>
  );
}
