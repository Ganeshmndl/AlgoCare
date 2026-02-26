import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import ChildCareIcon from '@mui/icons-material/ChildCare';
import VaccinesIcon from '@mui/icons-material/Vaccines';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import { motion } from 'framer-motion';

export default function Pediatrics() {
  return (
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardContent>
              <Typography variant="h5" gutterBottom>Pediatrics</Typography>
              <Typography color="text.secondary">
                Pastel-forward UI optimized for pediatric care — calm and friendly visuals.
              </Typography>
            </CardContent>
          </Card>
        </motion.div>
      </Grid>
      <Grid item xs={12} md={4}>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card><CardContent>
            <Typography variant="subtitle1" sx={{ display:'flex', alignItems:'center', gap:1 }}><ChildCareIcon fontSize="small" /> Child Profiles</Typography>
            <Typography color="text.secondary">Track growth metrics and past visits.</Typography>
          </CardContent></Card>
        </motion.div>
      </Grid>
      <Grid item xs={12} md={4}>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card><CardContent>
            <Typography variant="subtitle1" sx={{ display:'flex', alignItems:'center', gap:1 }}><VaccinesIcon fontSize="small" /> Vaccinations</Typography>
            <Typography color="text.secondary">Schedules and due reminders.</Typography>
          </CardContent></Card>
        </motion.div>
      </Grid>
      <Grid item xs={12} md={4}>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card><CardContent>
            <Typography variant="subtitle1" sx={{ display:'flex', alignItems:'center', gap:1 }}><CalendarMonthIcon fontSize="small" /> Appointments</Typography>
            <Typography color="text.secondary">OPD and specialist slots for kids.</Typography>
          </CardContent></Card>
        </motion.div>
      </Grid>
    </Grid>
  );
}
