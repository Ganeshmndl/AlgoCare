import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import Grid from '@mui/material/Grid';
import ShieldIcon from '@mui/icons-material/Shield';

export default function Privacy() {
  return (
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <Card><CardContent>
          <Typography variant="h5" gutterBottom sx={{ display:'flex', alignItems:'center', gap:1 }}><ShieldIcon fontSize="small" /> Privacy Policy</Typography>
          <Typography color="text.secondary" sx={{ mb: 2 }}>
            We collect only the data required for care delivery and queue management. We never sell or share personal data with third parties.
          </Typography>
          <ul>
            <li>Data usage: appointment tokens, patient identifiers, and resource telemetry for operational purposes.</li>
            <li>Security: encrypted passwords, token-based authentication, role-scoped access.</li>
            <li>Retention: operational data retained for compliance; patients can request deletion of personal records subject to care constraints.</li>
            <li>Contact: support@algocare.com for privacy requests.</li>
          </ul>
        </CardContent></Card>
      </Grid>
    </Grid>
  );
}
