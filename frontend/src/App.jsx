import { Routes, Route } from 'react-router-dom';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Navbar from './components/Navbar.jsx';
import BreadcrumbsBar from './components/BreadcrumbsBar.jsx';
import Home from './pages/Home.jsx';
import QueueStatus from './pages/QueueStatus.jsx';
import Login from './pages/Login.jsx';
import Pediatrics from './pages/Pediatrics.jsx';
import { lazy, Suspense } from 'react';
const Opd = lazy(()=>import('./pages/Opd.jsx'));
const OpdDoctor = lazy(()=>import('./pages/OpdDoctor.jsx'));
const Resources = lazy(()=>import('./pages/Resources.jsx'));
const About = lazy(()=>import('./pages/About.jsx'));
const Privacy = lazy(()=>import('./pages/Privacy.jsx'));
import Signup from './pages/Signup.jsx';
const AdminDashboard = lazy(()=>import('./pages/AdminDashboard.jsx'));
const DoctorDashboard = lazy(()=>import('./pages/DoctorDashboard.jsx'));
const PatientDashboard = lazy(()=>import('./pages/PatientDashboard.jsx'));
import Protected from './components/Protected.jsx';
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';

export default function App({ toggleMode, mode, setModule, module }) {
  const location = useLocation();
  useEffect(() => {
    const p = location.pathname;
    let mod = 'patient';
    if (p.startsWith('/admin')) mod = 'admin';
    else if (p.startsWith('/doctor')) mod = 'staff';
    else if (p.startsWith('/patient')) mod = 'patient';
    else if (p.startsWith('/queue')) mod = 'emergency';
    else if (p.startsWith('/pediatrics')) mod = 'pediatric';
    else if (p.startsWith('/opd')) mod = 'patient';
    else if (p.startsWith('/resources')) mod = 'staff';
    else if (p.startsWith('/about') || p.startsWith('/privacy')) mod = 'patient';
    else mod = 'patient';
    setModule(mod);
    localStorage.setItem('theme_module', mod);
  }, [location.pathname, setModule]);
  return (
    <>
      <Navbar toggleMode={toggleMode} mode={mode} />
      <Container maxWidth="lg" sx={{ py: 3 }}>
        <BreadcrumbsBar />
        <Box sx={{ mt: 2, position: 'relative' }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <Suspense fallback={<div />}>
                <Routes location={location} >
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/queue/:doctorId" element={<QueueStatus />} />
                  <Route path="/signup" element={<Signup />} />
                  <Route path="/admin" element={<Protected role="admin"><AdminDashboard /></Protected>} />
                  <Route path="/doctor" element={<Protected role="doctor"><DoctorDashboard /></Protected>} />
                  <Route path="/patient" element={<Protected role="patient"><PatientDashboard /></Protected>} />
                  <Route path="/pediatrics" element={<Pediatrics />} />
                  <Route path="/opd" element={<Opd />} />
                  <Route path="/opd/:id" element={<OpdDoctor />} />
                  <Route path="/resources" element={<Resources />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/privacy" element={<Privacy />} />
                </Routes>
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </Box>
      </Container>
    </>
  );
}
