import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { getStoredAuth, clearAuth } from "../lib/auth.js";
import IconButton from "@mui/material/IconButton";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import LocalHotelIcon from "@mui/icons-material/LocalHotel";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import ChildCareIcon from "@mui/icons-material/ChildCare";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import PrivacyTipOutlinedIcon from "@mui/icons-material/PrivacyTipOutlined";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import MedicalServicesIcon from "@mui/icons-material/MedicalServices";
import PersonIcon from "@mui/icons-material/Person";
import LoginIcon from "@mui/icons-material/Login";
import HowToRegIcon from "@mui/icons-material/HowToReg";
import LogoutIcon from "@mui/icons-material/Logout";
import { useNavigate } from "react-router-dom";
import LogoMark from "./LogoMark.jsx";
import { Link } from "react-router-dom";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Divider from "@mui/material/Divider";
import { useState } from "react";

export default function Navbar({ toggleMode, mode }) {
  const { user } = getStoredAuth();
  const nav = useNavigate();
  const go = (path) => () => nav(path);
  const logout = () => {
    clearAuth();
    nav("/");
  };
  const [open, setOpen] = useState(false);
  const navItems = [
    { label: "OPD", icon: <LocalHospitalIcon />, onClick: go("/opd") },
    {
      label: "Beds",
      icon: <LocalHotelIcon />,
      onClick: go("/resources?tab=beds"),
    },
    { label: "Resources", icon: <Inventory2Icon />, onClick: go("/resources") },
    {
      label: "Pediatrics",
      icon: <ChildCareIcon />,
      onClick: go("/pediatrics"),
    },
    { label: "About", icon: <InfoOutlinedIcon />, onClick: go("/about") },
    {
      label: "Privacy",
      icon: <PrivacyTipOutlinedIcon />,
      onClick: go("/privacy"),
    },
  ];
  const authItems = [
    !user && { label: "Login", icon: <LoginIcon />, onClick: go("/login") },
    !user && {
      label: "Signup",
      icon: <HowToRegIcon />,
      onClick: go("/signup"),
    },
    user?.role === "admin" && {
      label: "Admin",
      icon: <AdminPanelSettingsIcon />,
      onClick: go("/admin"),
    },
    user?.role === "doctor" && {
      label: "Doctor",
      icon: <MedicalServicesIcon />,
      onClick: go("/doctor"),
    },
    user?.role === "patient" && {
      label: "Patient",
      icon: <PersonIcon />,
      onClick: go("/patient"),
    },
    user && { label: "Logout", icon: <LogoutIcon />, onClick: logout },
  ].filter(Boolean);
  return (
    <AppBar position="sticky" elevation={1}>
      <Toolbar>
        <Box
          sx={{ display: "flex", alignItems: "center" }}
          component={Link}
          to="/"
          style={{ textDecoration: "none" }}
        >
          <LogoMark size={22} color="#219ebc" />
          <Typography variant="h6" color="textPrimary" sx={{ ml: 1 }}>
            AlgoCare
          </Typography>
        </Box>
        <Box sx={{ flexGrow: 1 }} />
        <Box
          sx={{
            display: { xs: "none", md: "flex" },
            alignItems: "center",
            gap: 0.5,
          }}
        >
          <Button
            color="inherit"
            onClick={go("/opd")}
            startIcon={<LocalHospitalIcon fontSize="small" />}
          >
            OPD
          </Button>
          <Button
            color="inherit"
            onClick={go("/resources?tab=beds")}
            startIcon={<LocalHotelIcon fontSize="small" />}
          >
            Beds
          </Button>
          <Button
            color="inherit"
            onClick={go("/resources")}
            startIcon={<Inventory2Icon fontSize="small" />}
          >
            Resources
          </Button>
          <Button
            color="inherit"
            onClick={go("/pediatrics")}
            startIcon={<ChildCareIcon fontSize="small" />}
          >
            Pediatrics
          </Button>
          <Button
            color="inherit"
            onClick={go("/about")}
            startIcon={<InfoOutlinedIcon fontSize="small" />}
          >
            About
          </Button>
          <Button
            color="inherit"
            onClick={go("/privacy")}
            startIcon={<PrivacyTipOutlinedIcon fontSize="small" />}
          >
            Privacy
          </Button>
          <IconButton color="inherit" onClick={toggleMode} sx={{ mr: 1 }}>
            {mode === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
          </IconButton>
          {!user && (
            <Button
              color="inherit"
              onClick={go("/login")}
              startIcon={<LoginIcon fontSize="small" />}
            >
              Login
            </Button>
          )}
          {!user && (
            <Button
              color="inherit"
              onClick={go("/signup")}
              startIcon={<HowToRegIcon fontSize="small" />}
            >
              Signup
            </Button>
          )}
          {user?.role === "admin" && (
            <Button
              color="inherit"
              onClick={go("/admin")}
              startIcon={<AdminPanelSettingsIcon fontSize="small" />}
            >
              Admin
            </Button>
          )}
          {user?.role === "doctor" && (
            <Button
              color="inherit"
              onClick={go("/doctor")}
              startIcon={<MedicalServicesIcon fontSize="small" />}
            >
              Doctor
            </Button>
          )}
          {user?.role === "patient" && (
            <Button
              color="inherit"
              onClick={go("/patient")}
              startIcon={<PersonIcon fontSize="small" />}
            >
              Patient
            </Button>
          )}
          {user && (
            <Button
              color="inherit"
              onClick={logout}
              startIcon={<LogoutIcon fontSize="small" />}
            >
              Logout
            </Button>
          )}
        </Box>
        <Box sx={{ display: { xs: "flex", md: "none" }, alignItems: "center" }}>
          <IconButton
            color="inherit"
            onClick={() => setOpen(true)}
            title="Menu"
          >
            <MenuIcon />
          </IconButton>
          <IconButton color="inherit" onClick={toggleMode} title="Theme">
            {mode === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
          </IconButton>
          <Drawer anchor="right" open={open} onClose={() => setOpen(false)}>
            <Box sx={{ width: 280, p: 1 }}>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  mb: 1,
                }}
              >
                <Typography sx={{ fontWeight: 600, pl: 1 }}>Menu</Typography>
                <IconButton onClick={() => setOpen(false)}>
                  <CloseIcon />
                </IconButton>
              </Box>
              <List>
                {navItems.map((it) => (
                  <ListItemButton
                    key={it.label}
                    onClick={() => {
                      setOpen(false);
                      it.onClick();
                    }}
                  >
                    <ListItemIcon>{it.icon}</ListItemIcon>
                    <ListItemText primary={it.label} />
                  </ListItemButton>
                ))}
              </List>
              <Divider />
              <List>
                {authItems.map((it) => (
                  <ListItemButton
                    key={it.label}
                    onClick={() => {
                      setOpen(false);
                      it.onClick();
                    }}
                  >
                    <ListItemIcon>{it.icon}</ListItemIcon>
                    <ListItemText primary={it.label} />
                  </ListItemButton>
                ))}
              </List>
            </Box>
          </Drawer>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
