import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import { getStoredAuth, clearAuth } from '../lib/auth.js';
import IconButton from '@mui/material/IconButton';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import LocalHospitalIcon from '@mui/icons-material/LocalHospital';
import LocalHotelIcon from '@mui/icons-material/LocalHotel';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import ChildCareIcon from '@mui/icons-material/ChildCare';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PrivacyTipOutlinedIcon from '@mui/icons-material/PrivacyTipOutlined';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import MedicalServicesIcon from '@mui/icons-material/MedicalServices';
import PersonIcon from '@mui/icons-material/Person';
import LoginIcon from '@mui/icons-material/Login';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import LogoutIcon from '@mui/icons-material/Logout';
import { useNavigate } from 'react-router-dom';
import LogoMark from './LogoMark.jsx';
import { Link } from 'react-router-dom';

export default function Navbar({ toggleMode, mode }) {
  const { user } = getStoredAuth();
  const nav = useNavigate();
  const go = (path) => () => nav(path);
  const logout = () => { clearAuth(); nav('/'); };
  return (
    <AppBar position="sticky" elevation={1}>
      <Toolbar>
        <Box sx={{ display: 'flex', alignItems: 'center' }} component={Link} to="/" style={{ textDecoration: 'none' }}>
          <LogoMark size={22} color="#219ebc" />
          <Typography variant="h6" color="textPrimary" sx={{ ml: 1 }}>
            AlgoCare
          </Typography>
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 0.5 }}>
          <Button color="inherit" onClick={go('/opd')} startIcon={<LocalHospitalIcon fontSize="small" />}>OPD</Button>
          <Button color="inherit" onClick={go('/resources?tab=beds')} startIcon={<LocalHotelIcon fontSize="small" />}>Beds</Button>
          <Button color="inherit" onClick={go('/resources')} startIcon={<Inventory2Icon fontSize="small" />}>Resources</Button>
          <Button color="inherit" onClick={go('/pediatrics')} startIcon={<ChildCareIcon fontSize="small" />}>Pediatrics</Button>
          <Button color="inherit" onClick={go('/about')} startIcon={<InfoOutlinedIcon fontSize="small" />}>About</Button>
          <Button color="inherit" onClick={go('/privacy')} startIcon={<PrivacyTipOutlinedIcon fontSize="small" />}>Privacy</Button>
          <IconButton color="inherit" onClick={toggleMode} sx={{ mr: 1 }}>
            {mode==='dark' ? <LightModeIcon /> : <DarkModeIcon />}
          </IconButton>
          {!user && <Button color="inherit" onClick={go('/login')} startIcon={<LoginIcon fontSize="small" />}>Login</Button>}
          {!user && <Button color="inherit" onClick={go('/signup')} startIcon={<HowToRegIcon fontSize="small" />}>Signup</Button>}
          {user?.role==='admin' && <Button color="inherit" onClick={go('/admin')} startIcon={<AdminPanelSettingsIcon fontSize="small" />}>Admin</Button>}
          {user?.role==='doctor' && <Button color="inherit" onClick={go('/doctor')} startIcon={<MedicalServicesIcon fontSize="small" />}>Doctor</Button>}
          {user?.role==='patient' && <Button color="inherit" onClick={go('/patient')} startIcon={<PersonIcon fontSize="small" />}>Patient</Button>}
          {user && <Button color="inherit" onClick={logout} startIcon={<LogoutIcon fontSize="small" />}>Logout</Button>}
        </Box>
        <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 0.5 }}>
          <IconButton color="inherit" onClick={go('/opd')} title="OPD"><LocalHospitalIcon /></IconButton>
          <IconButton color="inherit" onClick={go('/resources?tab=beds')} title="Beds"><LocalHotelIcon /></IconButton>
          <IconButton color="inherit" onClick={go('/resources')} title="Resources"><Inventory2Icon /></IconButton>
          <IconButton color="inherit" onClick={go('/pediatrics')} title="Pediatrics"><ChildCareIcon /></IconButton>
          <IconButton color="inherit" onClick={go('/about')} title="About"><InfoOutlinedIcon /></IconButton>
          <IconButton color="inherit" onClick={go('/privacy')} title="Privacy"><PrivacyTipOutlinedIcon /></IconButton>
          <IconButton color="inherit" onClick={toggleMode} title="Theme">{mode==='dark' ? <LightModeIcon /> : <DarkModeIcon />}</IconButton>
          {!user && <IconButton color="inherit" onClick={go('/login')} title="Login"><LoginIcon /></IconButton>}
          {!user && <IconButton color="inherit" onClick={go('/signup')} title="Signup"><HowToRegIcon /></IconButton>}
          {user?.role==='admin' && <IconButton color="inherit" onClick={go('/admin')} title="Admin"><AdminPanelSettingsIcon /></IconButton>}
          {user?.role==='doctor' && <IconButton color="inherit" onClick={go('/doctor')} title="Doctor"><MedicalServicesIcon /></IconButton>}
          {user?.role==='patient' && <IconButton color="inherit" onClick={go('/patient')} title="Patient"><PersonIcon /></IconButton>}
          {user && <IconButton color="inherit" onClick={logout} title="Logout"><LogoutIcon /></IconButton>}
        </Box>
      </Toolbar>
    </AppBar>
  );
}
