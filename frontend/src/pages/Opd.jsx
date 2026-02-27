import { useEffect, useState } from "react";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Chip from "@mui/material/Chip";
import { motion } from "framer-motion";
import api from "../lib/api.js";
import { useNavigate, useLocation } from "react-router-dom";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import MonitorHeartIcon from "@mui/icons-material/MonitorHeart";
import PsychologyIcon from "@mui/icons-material/Psychology";
import OrthopedicsIcon from "@mui/icons-material/Accessible"; // fallback icon
import ScienceIcon from "@mui/icons-material/Science";
import Diversity3Icon from "@mui/icons-material/Diversity3";
import { getSocket } from "../lib/socket.js";

export default function Opd() {
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("");
  const [view, setView] = useState("explore"); // 'explore' | 'live'
  const [queues, setQueues] = useState({});
  const nav = useNavigate();
  const loc = useLocation();
  useEffect(() => {
    api.get("/api/doctors").then((r) => setDoctors(r.data));
    const s = getSocket();
    const onDoc = async (card) => {
      // Update doctor card details
      setDoctors((prev) => {
        const i = prev.findIndex((x) => x.id === card.id);
        if (i === -1) return prev;
        const next = prev.slice();
        next[i] = { ...next[i], ...card };
        return next;
      });
      // For Live view, immediately refresh that doctor's queue
      if (card?.id && view === "live") {
        try {
          const r = await api.get(`/api/queue/doctor/${card.id}`);
          setQueues((q) => ({ ...q, [card.id]: r.data }));
        } catch {}
      }
    };
    s.on("doctor:update", onDoc);
    return () => {
      s.off("doctor:update", onDoc);
    };
  }, []);
  // fetch per-doctor queues for Live view
  useEffect(() => {
    let active = true;
    const fetchAll = async () => {
      const ids = doctors.map((d) => d.id);
      await Promise.all(
        ids.map(async (id) => {
          try {
            const r = await api.get(`/api/queue/doctor/${id}`);
            if (active) setQueues((q) => ({ ...q, [id]: r.data }));
          } catch {}
        }),
      );
    };
    if (doctors.length && view === "live") {
      fetchAll();
      const t = setInterval(fetchAll, 15000);
      return () => {
        active = false;
        clearInterval(t);
      };
    }
  }, [doctors, view]);
  useEffect(() => {
    const params = new URLSearchParams(loc.search);
    const d = params.get("dept");
    if (d) setDept(d);
  }, [loc.search]);
  const departments = [
    "All",
    ...[...new Set(doctors.map((d) => d.department).filter(Boolean))],
  ];
  const filtered = doctors.filter(
    (d) =>
      (!dept || dept === "All" || d.department === dept) &&
      d.name.toLowerCase().includes(search.toLowerCase()),
  );
  const iconFor = (d) => {
    if (d === "General Medicine") return <LocalHospitalIcon fontSize="small" />;
    if (d === "Cardiology") return <MonitorHeartIcon fontSize="small" />;
    if (d === "Neurology") return <PsychologyIcon fontSize="small" />;
    if (d === "Orthopedics") return <OrthopedicsIcon fontSize="small" />;
    if (d === "ICU") return <ScienceIcon fontSize="small" />;
    if (d === "Emergency") return <Diversity3Icon fontSize="small" />;
    return <LocalHospitalIcon fontSize="small" />;
  };
  const colorFor = (d) => {
    if (d === "Emergency") return "#ef4444";
    if (d === "ICU") return "#7c3aed";
    if (d === "Cardiology") return "#fb7185";
    if (d === "Neurology") return "#06b6d4";
    if (d === "Orthopedics") return "#22c55e";
    if (d === "General Medicine") return "#0ea5a4";
    return "#219ebc";
  };
  const stats = {
    onDuty: doctors.filter((d) => d.available).length,
    emergencies: doctors.reduce((a, b) => a + (b.emergencyCount || 0), 0),
    inQueues: doctors.reduce((a, b) => a + (b.queueLength || 0), 0),
  };
  // derive live items
  const liveItems = (() => {
    const items = doctors.map((d) => {
      const q = queues[d.id]?.queue || [];
      const current = q.find((x) => x.status === "in_progress");
      const next = q.find((x) => x.status === "queued");
      return { d, current, next };
    });
    const inProgress = items
      .filter((x) => x.current)
      .sort((a, b) => {
        const ta = new Date(a.current.startedAt || 0).getTime();
        const tb = new Date(b.current.startedAt || 0).getTime();
        return tb - ta;
      });
    const upcoming = items
      .filter((x) => !x.current && x.next)
      .sort((a, b) => {
        const ea = a.next.etaMin ?? 0;
        const eb = b.next.etaMin ?? 0;
        return ea - eb;
      });
    return { inProgress, upcoming };
  })();
  return (
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Typography variant="h6">Today’s Stats</Typography>
            <div
              style={{
                display: "flex",
                gap: 16,
                flexWrap: "wrap",
                marginTop: 6,
              }}
            >
              <Chip label={`On Duty · ${stats.onDuty}`} color="primary" />
              <Chip
                label={`Emergencies · ${stats.emergencies}`}
                color="error"
              />
              <Chip label={`In Queues · ${stats.inQueues}`} />
            </div>
          </CardContent>
        </Card>
      </Grid>
      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Tabs value={view} onChange={(_e, v) => setView(v)}>
              <Tab value="explore" label="Explore OPD" />
              <Tab value="live" label="Live Queue" />
            </Tabs>
            <div style={{ marginTop: 8 }}>
              <div
                style={{
                  padding: 10,
                  borderRadius: 8,
                  border: "1px solid rgba(2,48,71,0.15)",
                  background: "rgba(2,48,71,0.06)",
                  color: "#023047",
                  fontSize: 14,
                  overflowX: "auto",
                  whiteSpace: "nowrap",
                }}
              >
                <strong style={{ marginRight: 8 }}>OPD Available:</strong>
                {doctors
                  .filter((d) => (d.opdRemaining ?? 0) > 0)
                  .map((d) => `${d.name} (${d.opdRemaining})`)
                  .join(" • ") || "No OPD available right now"}
              </div>
            </div>
          </CardContent>
        </Card>
      </Grid>
      {view === "explore" && (
        <>
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h5" gutterBottom>
                  Explore OPD
                </Typography>
                <Typography color="text.secondary">
                  Browse by department, see queue sizes and average time, open
                  details for any doctor.
                </Typography>
                <Grid container spacing={2} sx={{ mt: 1 }}>
                  <Grid item xs={12} md={6}>
                    <TextField
                      fullWidth
                      placeholder="Search doctors by name"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </Grid>
                  <Grid item xs={12} md={6}>
                    <Tabs
                      value={dept || "All"}
                      onChange={(_e, v) => setDept(v)}
                      variant="scrollable"
                      scrollButtons
                      allowScrollButtonsMobile
                    >
                      {departments.map((d) => (
                        <Tab
                          key={d || "All"}
                          value={d}
                          label={
                            <span
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                              }}
                            >
                              {d !== "All" && iconFor(d)} {d}
                            </span>
                          }
                        />
                      ))}
                    </Tabs>
                    <div
                      style={{
                        display: "flex",
                        gap: 8,
                        flexWrap: "wrap",
                        marginTop: 8,
                      }}
                    >
                      {[
                        "Emergency",
                        "General Medicine",
                        "Cardiology",
                        "Neurology",
                        "Orthopedics",
                        "ICU",
                      ]
                        .filter((x) => departments.includes(x))
                        .map((x) => (
                          <Chip
                            key={x}
                            size="small"
                            color={dept === x ? "primary" : "default"}
                            icon={iconFor(x)}
                            label={x}
                            onClick={() => setDept(x)}
                          />
                        ))}
                    </div>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12}>
            <Grid container spacing={1}>
              {filtered.map((d) => (
                <Grid key={d.id} item xs={12} md={6} lg={4}>
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card
                      sx={{
                        cursor: "pointer",
                        borderLeft: `4px solid ${colorFor(d.department)}`,
                      }}
                      onClick={() => nav(`/opd/${d.id}`)}
                    >
                      <CardContent>
                        <Typography
                          variant="subtitle1"
                          sx={{ display: "flex", alignItems: "center", gap: 1 }}
                        >
                          {iconFor(d.department)} {d.name}
                        </Typography>
                        <Typography color="text.secondary">
                          {d.department} • Queue {d.queueLength} • T {d.avgT}{" "}
                          min • Current {d.currentToken}
                        </Typography>
                        <div
                          style={{
                            display: "flex",
                            gap: 8,
                            marginTop: 6,
                            flexWrap: "wrap",
                          }}
                        >
                          {d.emergencyCount > 0 && (
                            <Chip
                              size="small"
                              color="error"
                              label={`Emergency ${d.emergencyCount}`}
                            />
                          )}
                          <Chip
                            size="small"
                            color={
                              (d.opdRemaining ?? 0) > 0 ? "success" : "default"
                            }
                            label={
                              (d.opdRemaining ?? 0) > 0
                                ? `OPD Available (${d.opdRemaining})`
                                : "OPD Full"
                            }
                          />
                          <Chip
                            size="small"
                            label={d.available ? "On Duty" : "Off Duty"}
                            color={d.available ? "success" : "default"}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </Grid>
        </>
      )}
      {view === "live" && (
        <>
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant="h5" gutterBottom>
                  Live Queue
                </Typography>
                <Typography color="text.secondary">
                  All doctors’ current patients first, then the next upcoming
                  across departments.
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  In Progress
                </Typography>
                {liveItems.inProgress.length === 0 && (
                  <Typography color="text.secondary">
                    No consultations in progress.
                  </Typography>
                )}
                {liveItems.inProgress.map(({ d, current }) => (
                  <motion.div
                    key={`${d.id}-in`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card
                      sx={{
                        mb: 1,
                        borderLeft: `4px solid ${colorFor(d.department)}`,
                      }}
                    >
                      <CardContent>
                        <Typography sx={{ fontWeight: 600 }}>
                          {d.name} • {d.department}
                        </Typography>
                        <Typography
                          sx={{ display: "flex", alignItems: "center", gap: 1 }}
                          color="text.secondary"
                        >
                          <span>Token {current.token}</span>
                          {current.isSenior && (
                            <Chip size="small" color="warning" label="Senior" />
                          )}
                          <span>
                            • {current.patientEmail || "-"} • Started{" "}
                            {current.startedAt
                              ? new Date(current.startedAt).toLocaleTimeString()
                              : "-"}
                          </span>
                        </Typography>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  Next Turns
                </Typography>
                {liveItems.upcoming.length === 0 && (
                  <Typography color="text.secondary">
                    No queued patients.
                  </Typography>
                )}
                {liveItems.upcoming.map(({ d, next }) => (
                  <motion.div
                    key={`${d.id}-next`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card
                      sx={{
                        mb: 1,
                        borderLeft: `4px solid ${colorFor(d.department)}`,
                      }}
                    >
                      <CardContent>
                        <Typography sx={{ fontWeight: 600 }}>
                          {d.name} • {d.department}
                        </Typography>
                        <Typography
                          sx={{ display: "flex", alignItems: "center", gap: 1 }}
                          color="text.secondary"
                        >
                          <span>Next Token {next.token}</span>
                          {next.isSenior && (
                            <Chip size="small" color="warning" label="Senior" />
                          )}
                          <span>
                            • {next.patientEmail || "-"} • ETA{" "}
                            {typeof next.etaMin !== "undefined"
                              ? `${next.etaMin} min`
                              : "-"}
                          </span>
                        </Typography>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </CardContent>
            </Card>
          </Grid>
        </>
      )}
    </Grid>
  );
}
