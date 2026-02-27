import { useEffect, useMemo, useState } from "react";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import TextField from "@mui/material/TextField";
import api from "../lib/api.js";
import { getSocket } from "../lib/socket.js";
import { getStoredAuth } from "../lib/auth.js";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Chip from "@mui/material/Chip";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import HistoryIcon from "@mui/icons-material/History";
import PauseCircleOutlineIcon from "@mui/icons-material/PauseCircleOutline";
import PlayCircleOutlineIcon from "@mui/icons-material/PlayCircleOutline";
import StopCircleIcon from "@mui/icons-material/StopCircle";
import Pagination from "@mui/material/Pagination";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PauseIcon from "@mui/icons-material/Pause";
import MedicationIcon from "@mui/icons-material/Medication";
import HourglassBottomIcon from "@mui/icons-material/HourglassBottom";
import NotesIcon from "@mui/icons-material/Notes";
import SpeedIcon from "@mui/icons-material/Speed";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import LocalFireDepartmentIcon from "@mui/icons-material/LocalFireDepartment";
// removed duplicate PlayCircleOutlineIcon import
// removed MUI Select to avoid Popper; using native select instead

export default function DoctorDashboard() {
  const [profile, setProfile] = useState(null);
  const [queue, setQueue] = useState({ T: 0, queue: [] });
  const [prescription, setPrescription] = useState("");
  const [slots, setSlots] = useState([]);
  const [slotForm, setSlotForm] = useState({ date: "", start: "", end: "" });
  const [currentPatient, setCurrentPatient] = useState(null);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState("queue");
  const [needComplete, setNeedComplete] = useState(false);
  const [awaitNext, setAwaitNext] = useState(false);
  const [error, setError] = useState("");
  const [day, setDay] = useState(() => {
    const t = new Date();
    return t.toISOString().slice(0, 10);
  });
  const [completed, setCompleted] = useState([]);
  const [waiting, setWaiting] = useState([]);
  const [page, setPage] = useState(1);
  const pageSize = 5;
  const [tokenFilter, setTokenFilter] = useState("");
  const [rx, setRx] = useState({
    meds: "",
    dosage: "",
    duration: "",
    notes: "",
  });
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [emailFilter, setEmailFilter] = useState("");
  const [elapsedLabel, setElapsedLabel] = useState("");
  const [timerPaused, setTimerPaused] = useState(false);
  const [recurring, setRecurring] = useState({
    rangeStart: "",
    rangeEnd: "",
    weekdays: [],
  });
  const [slotBusy, setSlotBusy] = useState(false);
  const [toast, setToast] = useState({
    open: false,
    msg: "",
    severity: "error",
  });
  const showToast = (msg, severity = "error") =>
    setToast({ open: true, msg, severity });
  useEffect(() => {
    if (!currentPatient?.startedAt) {
      setElapsedLabel("");
      return;
    }
    const started = new Date(currentPatient.startedAt).getTime();
    const fmt = (ms) => {
      const m = Math.floor(ms / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    };
    const tick = () => {
      if (!timerPaused) setElapsedLabel(`Elapsed ${fmt(Date.now() - started)}`);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [currentPatient?.startedAt, timerPaused]);
  const loadToday = async () => {
    const resW = await api.get("/api/doctor/appointments", {
      params: { status: "queued", day: "today" },
    });
    setWaiting(resW.data || []);
    const resC = await api.get("/api/doctor/appointments", {
      params: { status: "completed", day: "today" },
    });
    setCompleted(resC.data || []);
  };
  const toggleTimer = async () => {
    if (!currentPatient) return;
    const goingToPause = !timerPaused;
    setTimerPaused(goingToPause);
    try {
      const url = goingToPause
        ? `/api/queue/doctor/${doctorId}/pause`
        : `/api/queue/doctor/${doctorId}/resume`;
      const r = await api.post(url);
      const appt = r.data?.inProgress;
      if (appt) setCurrentPatient(appt);
    } catch {
      // keep UI state; server catch-up will happen on next action
    }
  };
  const loadProfile = async () => {
    try {
      const r = await api.get("/api/doctor/me");
      setProfile(r.data);
      const q = await api.get(
        `/api/queue/doctor/${r.data._id || r.data.id || r.data.user}`,
      );
      setQueue(q.data);
      setCurrentPatient(
        (q.data?.queue || []).find((a) => a.status === "in_progress") || null,
      );
      try {
        const over = await api.get(
          `/api/doctors/${r.data._id || r.data.id || r.data.user}`,
        );
        setProfile((p) => ({
          ...(p || {}),
          opdRemainingToday: over.data?.opdRemaining,
        }));
      } catch {}
      const sresp = await api.get("/api/doctor/slots");
      setSlots(sresp.data);
      const s = getSocket();
      const docId = r.data._id || r.data.id || r.data.user;
      s.emit("join:doctor", docId);
      const onQ = (data) => {
        setQueue(data);
        const ip =
          (data?.queue || []).find((a) => a.status === "in_progress") || null;
        setCurrentPatient(ip);
      };
      const onDoc = (card) => {
        if (card?.id !== (docId?.toString?.() || String(docId))) return;
        setProfile((p) => ({
          ...(p || {}),
          available: card.available,
          currentToken: card.currentToken,
        }));
      };
      s.on("queue:update", onQ);
      s.on("doctor:update", onDoc);
      return () => {
        s.emit("leave:doctor", docId);
        s.off("queue:update", onQ);
        s.off("doctor:update", onDoc);
      };
    } catch (e) {
      setError(
        "Doctor profile not found. Ask admin to provision your account as a Doctor.",
      );
    }
  };
  useEffect(() => {
    loadProfile();
    return () => {
      const s = getSocket();
      if (profile)
        s.emit("leave:doctor", profile._id || profile.id || profile.user);
    };
  }, []);
  useEffect(() => {
    const ip =
      (queue?.queue || []).find((a) => a.status === "in_progress") || null;
    setCurrentPatient(ip);
  }, [queue]);
  useEffect(() => {
    if (profile) loadToday();
  }, [profile]);
  if (error) {
    return (
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6">Doctor Dashboard</Typography>
              <Typography color="error">{error}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    );
  }
  if (!profile) return null;
  const doctorId = profile._id || profile.id || profile.user;
  const callNext = async () => {
    if (!profile.available) return;
    if (currentPatient) {
      setNeedComplete(true);
      return;
    }
    setAwaitNext(true);
    const r = await api.post(`/api/queue/doctor/${doctorId}/call-next`);
    const appt = r.data?.inProgress;
    setAwaitNext(false);
    setCurrentPatient(appt || null);
    if (appt?.patientEmail) {
      const h = await api.get(
        `/api/patient/history?email=${encodeURIComponent(appt.patientEmail)}`,
      );
      setHistory(h.data || []);
    } else if (appt?.patientPhone) {
      const h = await api.get(
        `/api/patient/history?phone=${encodeURIComponent(appt.patientPhone)}`,
      );
      setHistory(h.data || []);
    } else {
      setHistory([]);
    }
  };
  const callEmergency = async () => {
    if (!profile.available) return;
    if (currentPatient) {
      setNeedComplete(true);
      return;
    }
    setAwaitNext(true);
    const r = await api.post(
      `/api/queue/doctor/${doctorId}/call-next?priority=emergency`,
    );
    const appt = r.data?.inProgress;
    setAwaitNext(false);
    setCurrentPatient(appt || null);
    if (appt?.patientEmail) {
      const h = await api.get(
        `/api/patient/history?email=${encodeURIComponent(appt.patientEmail)}`,
      );
      setHistory(h.data || []);
    } else if (appt?.patientPhone) {
      const h = await api.get(
        `/api/patient/history?phone=${encodeURIComponent(appt.patientPhone)}`,
      );
      setHistory(h.data || []);
    } else {
      setHistory([]);
    }
  };
  const complete = async () => {
    try {
      const hasStructured = rx.meds || rx.dosage || rx.duration || rx.notes;
      const payload = { prescription };
      if (hasStructured) {
        payload.prescription = `Meds: ${rx.meds || "-"}; Dosage: ${rx.dosage || "-"}; Duration: ${rx.duration || "-"}; Notes: ${rx.notes || "-"}`;
        payload.rxMeds = rx.meds || "";
        payload.rxDosage = rx.dosage || "";
        payload.rxDuration = rx.duration || "";
        payload.rxNotes = rx.notes || "";
      }
      await api.post(`/api/queue/doctor/${doctorId}/complete`, payload);
      setPrescription("");
      setRx({ meds: "", dosage: "", duration: "", notes: "" });
      setCurrentPatient(null);
      setHistory([]);
      showToast("Completed", "success");
      await callNext();
    } catch (e) {
      const msg = e?.response?.data?.error || "Failed to complete";
      showToast(msg, "error");
    } finally {
      setNeedComplete(false);
    }
  };
  const saveWorking = async () => {
    try {
      const body = {
        workingHours: profile.workingHours,
        department: profile.department,
        specialty: profile.specialty,
        education: profile.education,
        educationItems: profile.educationItems || [],
        available: profile.available,
        unit: profile.unit,
        room: profile.room,
        ...(profile.opdFee !== "" && typeof profile.opdFee !== "undefined"
          ? { opdFee: Number(profile.opdFee) }
          : {}),
        ...(profile.appointmentFee !== "" &&
        typeof profile.appointmentFee !== "undefined"
          ? { appointmentFee: Number(profile.appointmentFee) }
          : {}),
      };
      const r = await api.put("/api/doctor/me", body);
      setProfile(r.data);
      showToast("Profile saved", "success");
    } catch (e) {
      const msg = e?.response?.data?.error || "Failed to save profile";
      showToast(msg, "error");
    }
  };
  const addSlot = async () => {
    try {
      setSlotBusy(true);
      await api.post("/api/doctor/slots", slotForm);
      setSlotForm({ date: "", start: "", end: "" });
      const sresp = await api.get("/api/doctor/slots");
      setSlots(sresp.data);
      showToast("Slot added", "success");
    } catch (e) {
      const msg = e?.response?.data?.error || "Failed to add slot";
      showToast(msg, "error");
    } finally {
      setSlotBusy(false);
    }
  };
  const genSlots20 = async () => {
    try {
      setSlotBusy(true);
      // If weekdays + range set, run weekly instead
      if (
        !slotForm.date &&
        recurring.weekdays.length > 0 &&
        recurring.rangeStart &&
        recurring.rangeEnd
      ) {
        await genWeekly();
        return;
      }
      const payload = { ...slotForm, bulk: true, interval: 20 };
      if (!payload.date) {
        payload.date = new Date().toISOString().slice(0, 10);
      }
      await api.post("/api/doctor/slots", payload);
      setSlotForm({ date: "", start: "", end: "" });
      const sresp = await api.get("/api/doctor/slots");
      setSlots(sresp.data);
      showToast("20‑minute slots generated", "success");
    } catch (e) {
      const msg = e?.response?.data?.error || "Failed to generate slots";
      showToast(msg, "error");
    } finally {
      setSlotBusy(false);
    }
  };
  const toggleWeekday = (d) =>
    setRecurring((r) => {
      const has = r.weekdays.includes(d);
      return {
        ...r,
        weekdays: has
          ? r.weekdays.filter((x) => x !== d)
          : r.weekdays.concat(d),
      };
    });
  const genWeekly = async () => {
    try {
      setSlotBusy(true);
      await api.post("/api/doctor/slots", {
        start: slotForm.start,
        end: slotForm.end,
        interval: 20,
        recurring: true,
        weekdays: recurring.weekdays,
        rangeStart: recurring.rangeStart,
        rangeEnd: recurring.rangeEnd,
        bulk: true,
      });
      setRecurring({ rangeStart: "", rangeEnd: "", weekdays: [] });
      const sresp = await api.get("/api/doctor/slots");
      setSlots(sresp.data);
      showToast("Weekly slots generated", "success");
    } catch (e) {
      const msg = e?.response?.data?.error || "Failed to generate weekly slots";
      showToast(msg, "error");
    } finally {
      setSlotBusy(false);
    }
  };
  const removeSlot = async (id) => {
    try {
      await api.delete(`/api/doctor/slots/${id}`);
      const sresp = await api.get("/api/doctor/slots");
      setSlots(sresp.data);
      showToast("Slot deleted", "success");
    } catch (e) {
      const msg = e?.response?.data?.error || "Failed to delete slot";
      showToast(msg, "error");
    }
  };
  const filteredQueue = queue.queue
    .filter((q) => !tokenFilter || `${q.token}`.includes(tokenFilter.trim()))
    .filter((q) =>
      priorityFilter === "all"
        ? true
        : q.priority ===
          (priorityFilter === "emergency" ? "emergency" : "normal"),
    )
    .filter((q) =>
      !emailFilter
        ? true
        : (q.patientEmail || "")
            .toLowerCase()
            .includes(emailFilter.toLowerCase().trim()),
    );
  const groupedHistory = history.reduce((acc, h) => {
    const d = new Date(h.createdAt).toLocaleDateString();
    (acc[d] ||= []).push(h);
    return acc;
  }, {});
  const DEPARTMENTS = [
    "General Medicine",
    "Cardiology",
    "Orthopedics",
    "Gynecology",
    "Pediatrics",
    "ENT",
    "Dermatology",
    "Neurology",
    "Psychiatry",
    "Urology",
    "Ophthalmology",
    "Dental",
  ];
  return (
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Typography variant="subtitle1">
              Navigation{" "}
              {profile?.opdRemainingToday === 0 ? (
                <Chip
                  size="small"
                  color="warning"
                  label="Full Today"
                  sx={{ ml: 1 }}
                />
              ) : null}
            </Typography>
            <Tabs
              value={tab}
              onChange={(_e, v) => setTab(v)}
              sx={{ mt: 1 }}
              variant="scrollable"
              allowScrollButtonsMobile
            >
              <Tab value="queue" label="Queue" />
              <Tab value="patient" label="Current Patient" />
              <Tab value="profile" label="Profile" />
              <Tab value="appointments" label="Appointments" />
              <Tab value="slots" label="Slots" />
            </Tabs>
          </CardContent>
        </Card>
      </Grid>
      {tab === "queue" && (
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography
                variant="h6"
                sx={{ display: "flex", alignItems: "center", gap: 1 }}
              >
                <LocalHospitalIcon fontSize="small" /> Queue
              </Typography>
              <Typography color="text.secondary">
                Average T: {queue.T} min •{" "}
                {profile.available ? "Available" : "Not Available"}
              </Typography>
              {queue.queue.some(
                (q) => q.priority === "senior" && q.status === "queued",
              ) && (
                <div
                  style={{
                    marginTop: 8,
                    padding: 8,
                    borderLeft: "4px solid #f59e0b",
                    background: "#fef3c7",
                    borderRadius: 6,
                    color: "#92400e",
                  }}
                >
                  Senior citizen ticket in queue — they will be served next
                  after the current patient.
                </div>
              )}
              <div
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                  flexWrap: "wrap",
                  marginBottom: 8,
                }}
              >
                <div>
                  {["all", "normal", "emergency"].map((p) => (
                    <Chip
                      key={p}
                      label={p}
                      color={priorityFilter === p ? "primary" : "default"}
                      onClick={() => setPriorityFilter(p)}
                      sx={{ mr: 1 }}
                    />
                  ))}
                </div>
                <label
                  style={{ display: "flex", alignItems: "center", gap: 6 }}
                >
                  <input
                    type="checkbox"
                    checked={priorityFilter === "emergency"}
                    onChange={(e) =>
                      setPriorityFilter(e.target.checked ? "emergency" : "all")
                    }
                  />
                  <span>Only emergency</span>
                </label>
                <Chip
                  size="small"
                  color={
                    queue.queue.filter((q) => q.priority === "emergency")
                      .length > 0
                      ? "error"
                      : "default"
                  }
                  label={`Emergency: ${queue.queue.filter((q) => q.priority === "emergency").length}`}
                />
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <TextField
                  label="Token"
                  size="small"
                  value={tokenFilter}
                  onChange={(e) => setTokenFilter(e.target.value)}
                />
                <TextField
                  label="Email"
                  size="small"
                  value={emailFilter}
                  onChange={(e) => setEmailFilter(e.target.value)}
                />
              </div>
              <List>
                {filteredQueue.map((q) => (
                  <ListItem
                    key={q.token}
                    divider
                    sx={{
                      backgroundColor:
                        q.status === "in_progress"
                          ? "rgba(34,197,94,0.08)"
                          : q.priority === "emergency"
                            ? "rgba(239,68,68,0.08)"
                            : "transparent",
                    }}
                  >
                    <ListItemText
                      secondary={`ETA ${q.etaMin} min • ${q.status}`}
                      primary={
                        <>
                          {`Token ${q.token}`}{" "}
                          {q.priority === "emergency" && (
                            <Chip
                              size="small"
                              label="Emergency"
                              color="error"
                              sx={{ ml: 1 }}
                            />
                          )}{" "}
                          {q.isSenior && (
                            <Chip
                              size="small"
                              label="Senior Citizen"
                              color="warning"
                              sx={{ ml: 1 }}
                            />
                          )}
                        </>
                      }
                    />
                  </ListItem>
                ))}
              </List>
              {/* Actions moved to Current Patient tab */}
            </CardContent>
          </Card>
        </Grid>
      )}
      {tab === "patient" && (
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography
                variant="h6"
                sx={{ display: "flex", alignItems: "center", gap: 1 }}
              >
                <HistoryIcon fontSize="small" /> Patient On Deck
              </Typography>
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  marginBottom: 8,
                  flexWrap: "wrap",
                }}
              >
                {!profile.available && (
                  <Chip
                    label="Start Day"
                    color="success"
                    onClick={async () => {
                      try {
                        // optimistic UI update for immediate responsiveness
                        setProfile((p) => ({ ...(p || {}), available: true }));
                        const body = {
                          available: true,
                          workingHours: profile.workingHours,
                          department: profile.department,
                          specialty: profile.specialty,
                          education: profile.education,
                          educationItems: profile.educationItems || [],
                          unit: profile.unit,
                          room: profile.room,
                        };
                        const r = await api.put("/api/doctor/me", body);
                        setProfile(r.data);
                        const q = await api.get(
                          `/api/queue/doctor/${doctorId}`,
                        );
                        setQueue(q.data);
                        setCurrentPatient(
                          (q.data?.queue || []).find(
                            (a) => a.status === "in_progress",
                          ) || null,
                        );
                      } catch {}
                    }}
                  />
                )}
                {/* Break is meaningful only when someone is in progress; otherwise hide to avoid Off Duty confusion */}
                {profile.available && currentPatient && (
                  <Chip label="Break" color="warning" onClick={toggleTimer} />
                )}
                {profile.available && (
                  <Chip
                    label="End Day"
                    color="error"
                    onClick={async () => {
                      if (currentPatient) return;
                      try {
                        setProfile((p) => ({
                          ...(p || {}),
                          available: false,
                          currentToken: 0,
                        }));
                        const body = {
                          available: false,
                          currentToken: 0,
                          workingHours: profile.workingHours,
                          department: profile.department,
                          specialty: profile.specialty,
                          education: profile.education,
                          educationItems: profile.educationItems || [],
                          unit: profile.unit,
                          room: profile.room,
                        };
                        const r = await api.put("/api/doctor/me", body);
                        setProfile(r.data);
                        const q = await api.get(
                          `/api/queue/doctor/${doctorId}`,
                        );
                        setQueue(q.data);
                        setCurrentPatient(
                          (q.data?.queue || []).find(
                            (a) => a.status === "in_progress",
                          ) || null,
                        );
                      } catch {}
                    }}
                  />
                )}
              </div>
              {!currentPatient && !profile.available && (
                <Typography color="text.secondary">
                  Not available. Start Day to begin.
                </Typography>
              )}
              {!currentPatient && profile.available && (
                <>
                  {queue.queue.find((q) => q.status === "queued") ? (
                    <>
                      <Typography sx={{ mb: 1 }}>
                        Coming Up: Token{" "}
                        {queue.queue.find((q) => q.status === "queued")?.token}{" "}
                        •{" "}
                        {queue.queue.find((q) => q.status === "queued")
                          ?.patientEmail || "-"}
                        {queue.queue.find((q) => q.status === "queued")
                          ?.isSenior && (
                          <Chip
                            size="small"
                            label="Senior Citizen"
                            color="warning"
                            sx={{ ml: 1 }}
                          />
                        )}
                      </Typography>
                      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                        <Button
                          size="small"
                          variant="contained"
                          color="secondary"
                          startIcon={<PlayCircleOutlineIcon />}
                          onClick={callNext}
                          disabled={!profile.available || awaitNext}
                        >
                          Call Next
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<LocalFireDepartmentIcon />}
                          onClick={callEmergency}
                          disabled={
                            !profile.available ||
                            awaitNext ||
                            !queue.queue.some((q) => q.priority === "emergency")
                          }
                        >
                          Call Emergency
                        </Button>
                      </div>
                    </>
                  ) : (
                    <Typography color="text.secondary">
                      No patients in queue
                    </Typography>
                  )}
                </>
              )}
              {currentPatient && (
                <>
                  <Typography sx={{ mb: 1 }}>
                    {currentPatient.patientEmail || "Not registered"} • Token{" "}
                    {currentPatient.token ?? "-"}
                    {currentPatient.isSenior && (
                      <Chip
                        size="small"
                        label="Senior Citizen"
                        color="warning"
                        sx={{ ml: 1 }}
                      />
                    )}
                  </Typography>
                  {elapsedLabel && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        marginBottom: 8,
                      }}
                    >
                      <Chip
                        size="small"
                        color={timerPaused ? "default" : "success"}
                        icon={timerPaused ? <PauseIcon /> : <PlayArrowIcon />}
                        label={elapsedLabel}
                        onClick={toggleTimer}
                      />
                      <Typography color="text.secondary">
                        Click to {timerPaused ? "resume" : "pause"} timer
                      </Typography>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={toggleTimer}
                      >
                        {timerPaused ? "Resume" : "Break"}
                      </Button>
                    </div>
                  )}
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      marginBottom: 8,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <Button
                      size="small"
                      variant="contained"
                      color="secondary"
                      startIcon={<PlayCircleOutlineIcon />}
                      onClick={callNext}
                      disabled={!profile.available || awaitNext}
                    >
                      Call Next
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<LocalFireDepartmentIcon />}
                      onClick={callEmergency}
                      disabled={
                        !profile.available ||
                        awaitNext ||
                        !queue.queue.some((q) => q.priority === "emergency")
                      }
                    >
                      Call Emergency
                    </Button>
                    <Button
                      size="small"
                      variant="outlined"
                      startIcon={<CheckCircleOutlineIcon />}
                      disabled={!!currentPatient?.pausedAt}
                      onClick={() => setNeedComplete(true)}
                    >
                      Complete
                    </Button>
                    <Chip
                      size="small"
                      color={
                        filteredQueue.filter((q) => q.priority === "emergency")
                          .length > 0
                          ? "error"
                          : "default"
                      }
                      label={`Emergency: ${filteredQueue.filter((q) => q.priority === "emergency").length}`}
                    />
                  </div>
                  {currentPatient?.pausedAt && (
                    <Chip
                      size="small"
                      color="error"
                      label="Paused"
                      sx={{ mb: 1 }}
                    />
                  )}
                  {currentPatient.patientEmail && (
                    <>
                      <Typography variant="subtitle2" gutterBottom>
                        History
                      </Typography>
                      <List sx={{ maxHeight: 260, overflow: "auto" }}>
                        {Object.keys(groupedHistory).length === 0 && (
                          <Typography color="text.secondary">
                            No history
                          </Typography>
                        )}
                        {Object.entries(groupedHistory)
                          .sort((a, b) => new Date(b[0]) - new Date(a[0]))
                          .map(([d, items]) => (
                            <div key={d} style={{ marginBottom: 8 }}>
                              <Typography
                                sx={{
                                  fontSize: 13,
                                  color: "text.secondary",
                                  mb: 0.5,
                                }}
                              >
                                {d}
                              </Typography>
                              {items.map((h) => (
                                <ListItem key={h._id}>
                                  <ListItemText
                                    primary={`${new Date(h.createdAt).toLocaleTimeString()} • ${h.status} • ${h.doctorName || "Doctor"} (${h.doctorDepartment || "-"})`}
                                    secondary={
                                      h.rx &&
                                      (h.rx.meds ||
                                        h.rx.dosage ||
                                        h.rx.duration ||
                                        h.rx.notes)
                                        ? "Prescription"
                                        : h.prescription
                                          ? `Rx: ${h.prescription}`
                                          : "No prescription"
                                    }
                                  />
                                  {h.rx &&
                                    (h.rx.meds ||
                                      h.rx.dosage ||
                                      h.rx.duration ||
                                      h.rx.notes) && (
                                      <div
                                        style={{
                                          display: "flex",
                                          gap: 6,
                                          flexWrap: "wrap",
                                        }}
                                      >
                                        {h.rx.meds && (
                                          <Chip
                                            size="small"
                                            color="primary"
                                            icon={<MedicationIcon />}
                                            label={h.rx.meds}
                                          />
                                        )}
                                        {h.rx.dosage && (
                                          <Chip
                                            size="small"
                                            color="warning"
                                            icon={<SpeedIcon />}
                                            label={`@ ${h.rx.dosage}`}
                                          />
                                        )}
                                        {h.rx.duration && (
                                          <Chip
                                            size="small"
                                            color="success"
                                            icon={<HourglassBottomIcon />}
                                            label={`for ${h.rx.duration}`}
                                          />
                                        )}
                                        {h.rx.notes && (
                                          <Chip
                                            size="small"
                                            icon={<NotesIcon />}
                                            label={h.rx.notes}
                                          />
                                        )}
                                      </div>
                                    )}
                                </ListItem>
                              ))}
                            </div>
                          ))}
                      </List>
                    </>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </Grid>
      )}
      {tab === "queue" && (
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography
                variant="h6"
                sx={{ display: "flex", alignItems: "center", gap: 1 }}
              >
                <CalendarMonthIcon fontSize="small" /> Today
              </Typography>
              <Typography variant="subtitle2" sx={{ mt: 1 }}>
                Waiting
              </Typography>
              <List>
                {waiting
                  .slice(
                    (page - 1) * pageSize,
                    (page - 1) * pageSize + pageSize,
                  )
                  .map((w) => (
                    <ListItem key={w._id} divider>
                      <ListItemText
                        primary={`Token ${w.token}`}
                        secondary={w.patientEmail}
                      />
                    </ListItem>
                  ))}
              </List>
              <Typography variant="subtitle2" sx={{ mt: 2 }}>
                Completed
              </Typography>
              <List>
                {completed
                  .slice(
                    (page - 1) * pageSize,
                    (page - 1) * pageSize + pageSize,
                  )
                  .map((c) => (
                    <ListItem key={c._id} divider>
                      <ListItemText
                        primary={`${new Date(c.endedAt || c.createdAt).toLocaleTimeString()} • ${c.patientEmail}`}
                        secondary={`Duration ${c.durationMin || "-"} min`}
                      />
                    </ListItem>
                  ))}
              </List>
              <Pagination
                sx={{ mt: 1 }}
                count={
                  Math.ceil(
                    Math.max(waiting.length, completed.length) / pageSize,
                  ) || 1
                }
                page={page}
                onChange={(_e, v) => setPage(v)}
              />
            </CardContent>
          </Card>
        </Grid>
      )}
      {tab === "profile" && (
        <>
          <Grid item xs={12} md={8}>
            <Card>
              <CardContent>
                <Typography variant="h6">Profile & Working Hours</Typography>
                <div style={{ margin: "8px 0" }}>
                  <Typography variant="caption" color="text.secondary">
                    Department
                  </Typography>
                  <select
                    value={profile.department || ""}
                    onChange={(e) =>
                      setProfile({ ...profile, department: e.target.value })
                    }
                    style={{
                      display: "block",
                      width: "100%",
                      padding: "10px",
                      borderRadius: 6,
                      border: "1px solid rgba(0,0,0,0.23)",
                    }}
                  >
                    <option value=""></option>
                    {DEPARTMENTS.map((d) => (
                      <option value={d} key={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <TextField
                  fullWidth
                  label="Specialty"
                  value={profile.specialty || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, specialty: e.target.value })
                  }
                  sx={{ my: 1 }}
                />
                <TextField
                  fullWidth
                  label="Education (summary)"
                  value={profile.education || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, education: e.target.value })
                  }
                  sx={{ my: 1 }}
                />
                <Typography variant="subtitle2" sx={{ mt: 1 }}>
                  Education Details
                </Typography>
                {(profile.educationItems || []).map((ed, idx) => (
                  <div
                    key={idx}
                    style={{ display: "flex", gap: 8, marginBottom: 8 }}
                  >
                    <TextField
                      label="Degree"
                      value={ed.degree || ""}
                      onChange={(e) =>
                        setProfile((p) => ({
                          ...p,
                          educationItems: (p.educationItems || []).map(
                            (x, i) =>
                              i === idx ? { ...x, degree: e.target.value } : x,
                          ),
                        }))
                      }
                    />
                    <TextField
                      label="Years"
                      type="number"
                      value={ed.years ?? ""}
                      onChange={(e) =>
                        setProfile((p) => ({
                          ...p,
                          educationItems: (p.educationItems || []).map(
                            (x, i) =>
                              i === idx
                                ? { ...x, years: Number(e.target.value) }
                                : x,
                          ),
                        }))
                      }
                    />
                    <TextField
                      label="Institution"
                      value={ed.institution || ""}
                      onChange={(e) =>
                        setProfile((p) => ({
                          ...p,
                          educationItems: (p.educationItems || []).map(
                            (x, i) =>
                              i === idx
                                ? { ...x, institution: e.target.value }
                                : x,
                          ),
                        }))
                      }
                    />
                    <Button
                      color="error"
                      onClick={() =>
                        setProfile((p) => ({
                          ...p,
                          educationItems: (p.educationItems || []).filter(
                            (_, i) => i !== idx,
                          ),
                        }))
                      }
                    >
                      Remove
                    </Button>
                  </div>
                ))}
                <Button
                  onClick={() =>
                    setProfile((p) => ({
                      ...p,
                      educationItems: [
                        ...(p.educationItems || []),
                        { degree: "", years: 0, institution: "" },
                      ],
                    }))
                  }
                >
                  Add Education
                </Button>
                <TextField
                  fullWidth
                  label="Unit (Hospital Unit/Wing)"
                  value={profile.unit || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, unit: e.target.value })
                  }
                  sx={{ my: 1 }}
                />
                <TextField
                  fullWidth
                  label="Room"
                  value={profile.room || ""}
                  onChange={(e) =>
                    setProfile({ ...profile, room: e.target.value })
                  }
                  sx={{ my: 1 }}
                />
                <TextField
                  fullWidth
                  label="Working Start"
                  value={profile.workingHours?.start || ""}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      workingHours: {
                        ...profile.workingHours,
                        start: e.target.value,
                      },
                    })
                  }
                  sx={{ my: 1 }}
                />
                <TextField
                  fullWidth
                  label="Working End"
                  value={profile.workingHours?.end || ""}
                  onChange={(e) =>
                    setProfile({
                      ...profile,
                      workingHours: {
                        ...profile.workingHours,
                        end: e.target.value,
                      },
                    })
                  }
                  sx={{ my: 1 }}
                />
                <TextField
                  fullWidth
                  type="number"
                  label="OPD Fee (₹)"
                  value={
                    profile.opdFee === 0 ||
                    typeof profile.opdFee === "undefined"
                      ? ""
                      : profile.opdFee
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    setProfile((p) => ({
                      ...(p || {}),
                      opdFee: v === "" ? "" : Number(v),
                    }));
                  }}
                  sx={{ my: 1 }}
                />
                <TextField
                  fullWidth
                  type="number"
                  label="Appointment Fee (₹)"
                  value={
                    profile.appointmentFee === 0 ||
                    typeof profile.appointmentFee === "undefined"
                      ? ""
                      : profile.appointmentFee
                  }
                  onChange={(e) => {
                    const v = e.target.value;
                    setProfile((p) => ({
                      ...(p || {}),
                      appointmentFee: v === "" ? "" : Number(v),
                    }));
                  }}
                  sx={{ my: 1 }}
                />
                <Button
                  variant="contained"
                  onClick={saveWorking}
                  sx={{ mr: 1 }}
                >
                  Save
                </Button>
                <div style={{ marginTop: 12 }}>
                  <Typography variant="subtitle2">OPD Capacity</Typography>
                  <TextField
                    type="number"
                    label="Default Daily OPD Capacity"
                    value={profile.defaultDailyOpdCap ?? 20}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        defaultDailyOpdCap:
                          e.target.value === "" ? "" : Number(e.target.value),
                      })
                    }
                    sx={{ my: 1, mr: 1 }}
                  />
                  <Button
                    variant="outlined"
                    onClick={async () => {
                      try {
                        await api.put("/api/doctor/me", {
                          defaultDailyOpdCap:
                            profile.defaultDailyOpdCap === ""
                              ? 20
                              : Number(profile.defaultDailyOpdCap),
                        });
                        const r = await api.get("/api/doctor/me");
                        setProfile(r.data);
                        showToast("Default OPD capacity updated", "success");
                      } catch (e) {
                        showToast(
                          e?.response?.data?.error ||
                            "Failed to update capacity",
                          "error",
                        );
                      }
                    }}
                  >
                    Apply Default
                  </Button>
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      marginTop: 8,
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <TextField
                      type="date"
                      label="Date (future)"
                      InputLabelProps={{ shrink: true }}
                      value={profile._capDate || ""}
                      onChange={(e) =>
                        setProfile({ ...profile, _capDate: e.target.value })
                      }
                    />
                    <TextField
                      type="number"
                      label="Cap"
                      value={profile._capVal ?? ""}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          _capVal:
                            e.target.value === "" ? "" : Number(e.target.value),
                        })
                      }
                    />
                    <Button
                      variant="outlined"
                      onClick={async () => {
                        try {
                          if (
                            !profile._capDate ||
                            typeof profile._capVal === "undefined"
                          )
                            return;
                          await api.put("/api/doctor/opd/capacity", {
                            days: [
                              {
                                date: profile._capDate,
                                cap: Number(profile._capVal),
                              },
                            ],
                          });
                          showToast("Capacity plan saved", "success");
                        } catch (e) {
                          showToast(
                            e?.response?.data?.error ||
                              "Failed to save capacity plan",
                            "error",
                          );
                        }
                      }}
                    >
                      Set For Date
                    </Button>
                  </div>
                </div>
                <Typography variant="h6" sx={{ mt: 2 }}>
                  Appointment Slots
                </Typography>
                <TextField
                  fullWidth
                  type="date"
                  label="Date"
                  InputLabelProps={{ shrink: true }}
                  value={slotForm.date}
                  onChange={(e) =>
                    setSlotForm({ ...slotForm, date: e.target.value })
                  }
                  sx={{
                    my: 1,
                    display: recurring.weekdays.length ? "none" : "block",
                  }}
                />
                <TextField
                  fullWidth
                  label="Start (HH:MM)"
                  value={slotForm.start}
                  onChange={(e) =>
                    setSlotForm({ ...slotForm, start: e.target.value })
                  }
                  sx={{ my: 1 }}
                />
                <TextField
                  fullWidth
                  label="End (HH:MM)"
                  value={slotForm.end}
                  onChange={(e) =>
                    setSlotForm({ ...slotForm, end: e.target.value })
                  }
                  sx={{ my: 1 }}
                />
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: "block", mb: 1 }}
                >
                  Mode:{" "}
                  {recurring.weekdays.length
                    ? "Weekly recurring (20‑min slots across selected weekdays and date range)"
                    : "Single‑day (20‑min slots on chosen date)"}
                </Typography>
                {!recurring.weekdays.length && (
                  <>
                    <Button
                      variant="outlined"
                      disabled={slotBusy || !slotForm.start || !slotForm.end}
                      onClick={addSlot}
                    >
                      Add Slot
                    </Button>
                    <Button
                      variant="contained"
                      sx={{ ml: 1 }}
                      disabled={slotBusy || !slotForm.start || !slotForm.end}
                      onClick={genSlots20}
                    >
                      Generate 20‑min Slots
                    </Button>
                  </>
                )}
                <Typography variant="subtitle2" sx={{ mt: 2 }}>
                  Weekly Recurring (20‑min)
                </Typography>
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    flexWrap: "wrap",
                    margin: "8px 0",
                  }}
                >
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                    (lbl, idx) => (
                      <Chip
                        key={lbl}
                        label={lbl}
                        color={
                          recurring.weekdays.includes(idx)
                            ? "primary"
                            : "default"
                        }
                        onClick={() => toggleWeekday(idx)}
                      />
                    ),
                  )}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <TextField
                    type="date"
                    label="From"
                    InputLabelProps={{ shrink: true }}
                    value={recurring.rangeStart}
                    onChange={(e) =>
                      setRecurring((r) => ({
                        ...r,
                        rangeStart: e.target.value,
                      }))
                    }
                  />
                  <TextField
                    type="date"
                    label="To"
                    InputLabelProps={{ shrink: true }}
                    value={recurring.rangeEnd}
                    onChange={(e) =>
                      setRecurring((r) => ({ ...r, rangeEnd: e.target.value }))
                    }
                  />
                </div>
                <Button
                  sx={{ mt: 1 }}
                  variant="outlined"
                  disabled={
                    slotBusy ||
                    !slotForm.start ||
                    !slotForm.end ||
                    !recurring.rangeStart ||
                    !recurring.rangeEnd ||
                    recurring.weekdays.length === 0
                  }
                  onClick={genWeekly}
                >
                  Generate Weekly
                </Button>
                <List sx={{ maxHeight: 240, overflow: "auto", mt: 1 }}>
                  {slots.map((sl) => (
                    <ListItem
                      key={sl._id}
                      secondaryAction={
                        <Button
                          size="small"
                          color="error"
                          onClick={() => removeSlot(sl._id)}
                        >
                          Delete
                        </Button>
                      }
                    >
                      <ListItemText
                        primary={`${new Date(sl.date).toLocaleDateString()} • ${sl.start}-${sl.end}`}
                        secondary={sl.booked ? "Booked" : "Available"}
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent>
                <Typography variant="h6">Personal Details</Typography>
                <Typography variant="subtitle2" sx={{ mt: 1 }}>
                  Name
                </Typography>
                <Typography color="text.secondary">
                  {profile.user?.name || "-"}
                </Typography>
                <Typography variant="subtitle2" sx={{ mt: 1 }}>
                  Email
                </Typography>
                <Typography color="text.secondary">
                  {profile.user?.email || "-"}
                </Typography>
                <Typography variant="subtitle2" sx={{ mt: 1 }}>
                  Department
                </Typography>
                <Typography color="text.secondary">
                  {profile.department || "-"}
                </Typography>
                <Typography variant="subtitle2" sx={{ mt: 1 }}>
                  Room / Unit
                </Typography>
                <Typography color="text.secondary">
                  {[profile.unit, profile.room].filter(Boolean).join(" • ") ||
                    "-"}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </>
      )}
      {tab === "appointments" && (
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="subtitle2" sx={{ mt: 1 }}>
                Queued
              </Typography>
              <List sx={{ maxHeight: 260, overflow: "auto" }}>
                {waiting.map((w) => (
                  <ListItem
                    key={w._id}
                    divider
                    secondaryAction={
                      <div style={{ display: "flex", gap: 8 }}>
                        <Button
                          size="small"
                          color="error"
                          onClick={async () => {
                            try {
                              await api.put(
                                `/api/doctor/appointments/${w._id}/cancel`,
                              );
                              showToast("Canceled", "success");
                              await loadToday();
                              const q = await api.get(
                                `/api/queue/doctor/${doctorId}`,
                              );
                              setQueue(q.data);
                              setCurrentPatient(
                                (q.data?.queue || []).find(
                                  (a) => a.status === "in_progress",
                                ) || null,
                              );
                            } catch (e) {
                              showToast(
                                e?.response?.data?.error || "Failed",
                                "error",
                              );
                            }
                          }}
                        >
                          Cancel
                        </Button>
                      </div>
                    }
                  >
                    <ListItemText
                      primary={`Token ${w.token} • ${w.patientEmail || "-"}`}
                      secondary={new Date(w.createdAt).toLocaleString()}
                    />
                  </ListItem>
                ))}
                {waiting.length === 0 && (
                  <ListItem>
                    <ListItemText primary="No queued appointments" />
                  </ListItem>
                )}
              </List>
              <Typography variant="subtitle2" sx={{ mt: 2 }}>
                Completed Today
              </Typography>
              <List sx={{ maxHeight: 220, overflow: "auto" }}>
                {completed.map((c) => (
                  <ListItem key={c._id} divider>
                    <ListItemText
                      primary={`${new Date(c.endedAt || c.createdAt).toLocaleTimeString()} • ${c.patientEmail || "-"}`}
                      secondary={`Duration ${c.durationMin || "-"} min`}
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      )}
      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setToast((t) => ({ ...t, open: false }))}
          severity={toast.severity}
          sx={{ width: "100%" }}
        >
          {toast.msg}
        </Alert>
      </Snackbar>
      {tab === "slots" && (
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6">Slots</Typography>
              <Typography variant="subtitle2" sx={{ mt: 1 }}>
                Booked Today
              </Typography>
              <List sx={{ maxHeight: 220, overflow: "auto" }}>
                {slots
                  .filter(
                    (s) =>
                      s.booked &&
                      new Date(s.date).toDateString() ===
                        new Date().toDateString(),
                  )
                  .map((sl) => (
                    <ListItem
                      key={`b-${sl._id}`}
                      secondaryAction={
                        <Button
                          size="small"
                          onClick={async () => {
                            try {
                              await api.post("/api/queue/ticket", {
                                doctorId,
                                email: sl.bookedBy,
                              });
                              showToast("Queued from booked slot", "success");
                              const q = await api.get(
                                `/api/queue/doctor/${doctorId}`,
                              );
                              setQueue(q.data);
                              setCurrentPatient(
                                (q.data?.queue || []).find(
                                  (a) => a.status === "in_progress",
                                ) || null,
                              );
                            } catch (e) {
                              const msg =
                                e?.response?.data?.error ||
                                "Failed to queue from slot";
                              showToast(msg, "error");
                            }
                          }}
                        >
                          Queue Token
                        </Button>
                      }
                    >
                      <ListItemText
                        primary={`${new Date(sl.date).toLocaleDateString()} • ${sl.start}-${sl.end}`}
                        secondary={sl.bookedBy || "Unknown"}
                      />
                    </ListItem>
                  ))}
                {slots.filter(
                  (s) =>
                    s.booked &&
                    new Date(s.date).toDateString() ===
                      new Date().toDateString(),
                ).length === 0 && (
                  <ListItem>
                    <ListItemText primary="No booked slots for today" />
                  </ListItem>
                )}
              </List>
              <List sx={{ maxHeight: 400, overflow: "auto" }}>
                {slots.map((sl) => (
                  <ListItem
                    key={sl._id}
                    secondaryAction={
                      <Button
                        size="small"
                        color="error"
                        onClick={() => removeSlot(sl._id)}
                      >
                        Delete
                      </Button>
                    }
                  >
                    <ListItemText
                      primary={`${new Date(sl.date).toLocaleDateString()} • ${sl.start}-${sl.end}`}
                      secondary={sl.booked ? "Booked" : "Available"}
                    />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>
      )}
      <Dialog open={needComplete} onClose={() => setNeedComplete(false)}>
        <DialogTitle>Complete current patient?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            You must complete the current patient before calling next.
          </Typography>
          <TextField
            fullWidth
            label="Meds"
            value={rx.meds}
            onChange={(e) => setRx({ ...rx, meds: e.target.value })}
            sx={{ mt: 2 }}
          />
          <TextField
            fullWidth
            label="Dosage"
            value={rx.dosage}
            onChange={(e) => setRx({ ...rx, dosage: e.target.value })}
            sx={{ mt: 1 }}
          />
          <TextField
            fullWidth
            label="Duration"
            value={rx.duration}
            onChange={(e) => setRx({ ...rx, duration: e.target.value })}
            sx={{ mt: 1 }}
          />
          <TextField
            fullWidth
            label="Notes"
            multiline
            minRows={2}
            value={rx.notes}
            onChange={(e) => setRx({ ...rx, notes: e.target.value })}
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setPrescription("");
              setRx({ meds: "", dosage: "", duration: "", notes: "" });
              complete();
            }}
          >
            Complete Without Prescription
          </Button>
          <Button variant="contained" onClick={complete}>
            Complete With Prescription
          </Button>
        </DialogActions>
      </Dialog>
    </Grid>
  );
}
