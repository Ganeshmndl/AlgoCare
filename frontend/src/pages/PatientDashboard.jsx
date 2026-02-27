import { useEffect, useState } from "react";
import Grid from "@mui/material/Grid";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Chip from "@mui/material/Chip";
import MedicationIcon from "@mui/icons-material/Medication";
import HourglassBottomIcon from "@mui/icons-material/HourglassBottom";
import NotesIcon from "@mui/icons-material/Notes";
import SpeedIcon from "@mui/icons-material/Speed";
import api from "../lib/api.js";
import { getStoredAuth } from "../lib/auth.js";
// removed MUI Select to avoid Popper; using native select instead
import ListItemSecondaryAction from "@mui/material/ListItemSecondaryAction";
import IconButton from "@mui/material/IconButton";
import EventAvailableIcon from "@mui/icons-material/EventAvailable";
import CancelIcon from "@mui/icons-material/Cancel";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import Divider from "@mui/material/Divider";
import Collapse from "@mui/material/Collapse";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import IconExpand from "@mui/icons-material/ExpandMore";
import HistoryIcon from "@mui/icons-material/History";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import LockResetIcon from "@mui/icons-material/LockReset";
import EventNoteIcon from "@mui/icons-material/EventNote";
import { getSocket } from "../lib/socket.js";

export default function PatientDashboard() {
  const [me, setMe] = useState(null);
  const [history, setHistory] = useState([]);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [doctors, setDoctors] = useState([]);
  const [doctorId, setDoctorId] = useState("");
  const [slots, setSlots] = useState([]);
  const [slotDate, setSlotDate] = useState("");
  const [tab, setTab] = useState("profile");
  const [detail, setDetail] = useState(null);
  const [expandedId, setExpandedId] = useState(null);
  const [toast, setToast] = useState({
    open: false,
    msg: "",
    severity: "success",
  });
  const [ticketInfo, setTicketInfo] = useState(null);
  const selectedDoctor = doctors.find((d) => d.id === doctorId);
  const load = async () => {
    const r = await api.get("/api/patient/me");
    setMe(r.data);
    const email = r.data?.user?.email;
    if (email) {
      const h = await api.get(
        `/api/patient/history?email=${encodeURIComponent(email)}`,
      );
      setHistory(h.data);
    }
    const d = await api.get("/api/doctors");
    setDoctors(d.data);
  };
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    if (!doctorId) {
      setSlots([]);
      return;
    }
    const loadSlots = () =>
      api
        .get(`/api/doctors/${doctorId}/slots`)
        .then((r) => setSlots(r.data || []));
    loadSlots();
    const s = getSocket();
    const onSlots = (p) => {
      if (p?.doctorId === doctorId) loadSlots();
    };
    s.on("slots:update", onSlots);
    return () => {
      s.off("slots:update", onSlots);
    };
  }, [doctorId]);
  if (!me) return null;
  const save = async () => {
    const body = {
      name: me.user?.name,
      age: me.patient?.age,
      gender: me.patient?.gender,
      phone: me.user?.phone,
      countryCode: me.user?.countryCode,
    };
    await api.put("/api/patient/me", body);
    load();
  };
  const changePw = async () => {
    await api.put("/api/patient/password", pw);
    setPw({ currentPassword: "", newPassword: "" });
  };
  const book = async (slotId) => {
    try {
      await api.post("/api/patient/slots/book", { doctorId, slotId });
      const refreshed = await api.get(`/api/doctors/${doctorId}/slots`);
      setSlots(refreshed.data || []);
      const doc = doctors.find((d) => d.id === doctorId);
      const just = refreshed.data.find((s) => (s._id || s.id) === slotId);
      const when = just
        ? `${new Date(just.date).toLocaleDateString()} • ${just.start}-${just.end}`
        : "";
      setToast({
        open: true,
        msg: `Booked slot for ${doc?.name || "Doctor"} • ${when}`,
        severity: "success",
      });
    } catch (e) {
      setToast({
        open: true,
        msg: e?.response?.data?.error || "Failed to book slot",
        severity: "error",
      });
    }
  };
  const cancel = async (slotId) => {
    try {
      await api.post("/api/patient/slots/cancel", { doctorId, slotId });
      const refreshed = await api.get(`/api/doctors/${doctorId}/slots`);
      setSlots(refreshed.data || []);
      setToast({ open: true, msg: "Slot canceled", severity: "success" });
    } catch (e) {
      setToast({
        open: true,
        msg: e?.response?.data?.error || "Unable to cancel",
        severity: "error",
      });
    }
  };
  const cancelAppt = async (appointmentId) => {
    try {
      await api.post(`/api/patient/appointments/${appointmentId}/cancel`);
      // refresh history
      const email = me?.user?.email;
      if (email) {
        const h = await api.get(
          `/api/patient/history?email=${encodeURIComponent(email)}`,
        );
        setHistory(h.data);
      }
      setToast({
        open: true,
        msg: "Appointment canceled",
        severity: "success",
      });
    } catch (e) {
      setToast({
        open: true,
        msg: e?.response?.data?.error || "Unable to cancel appointment",
        severity: "error",
      });
    }
  };
  const inProgress = history.filter((h) => h.status === "in_progress");
  const completed = history.filter((h) => h.status === "completed");
  const queued = history.filter((h) => h.status === "queued");
  return (
    <Grid container spacing={2}>
      <Grid item xs={12}>
        <Card>
          <CardContent>
            <Typography variant="h6">Patient Dashboard</Typography>
            <Tabs
              value={tab}
              onChange={(_e, v) => setTab(v)}
              sx={{ mt: 1 }}
              variant="scrollable"
              allowScrollButtonsMobile
            >
              <Tab
                value="profile"
                icon={<AccountCircleIcon fontSize="small" />}
                iconPosition="start"
                label="Profile"
              />
              <Tab
                value="password"
                icon={<LockResetIcon fontSize="small" />}
                iconPosition="start"
                label="Password"
              />
              <Tab
                value="history"
                icon={<HistoryIcon fontSize="small" />}
                iconPosition="start"
                label="History"
              />
              <Tab
                value="book"
                icon={<EventNoteIcon fontSize="small" />}
                iconPosition="start"
                label="Book Slot"
              />
              <Tab
                value="ticket"
                icon={<EventNoteIcon fontSize="small" />}
                iconPosition="start"
                label="OPD Ticket"
              />
            </Tabs>
          </CardContent>
        </Card>
      </Grid>
      {tab === "profile" && (
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6">My Profile</Typography>
              <TextField
                fullWidth
                label="Name"
                value={me.user?.name || ""}
                onChange={(e) =>
                  setMe({ ...me, user: { ...me.user, name: e.target.value } })
                }
                sx={{ my: 1 }}
              />
              <TextField
                fullWidth
                label="Email"
                value={me.user?.email || ""}
                disabled
                sx={{ my: 1 }}
              />
              <TextField
                fullWidth
                label="Age"
                value={me.patient?.age || ""}
                onChange={(e) =>
                  setMe({
                    ...me,
                    patient: { ...me.patient, age: e.target.value },
                  })
                }
                sx={{ my: 1 }}
              />
              <TextField
                fullWidth
                label="Gender"
                value={me.patient?.gender || ""}
                onChange={(e) =>
                  setMe({
                    ...me,
                    patient: { ...me.patient, gender: e.target.value },
                  })
                }
                sx={{ my: 1 }}
              />
              <Grid container spacing={1} sx={{ my: 1 }}>
                <Grid item xs={5}>
                  <TextField
                    fullWidth
                    select
                    label="Country Code"
                    value={me.user?.countryCode || "+91"}
                    onChange={(e) =>
                      setMe({
                        ...me,
                        user: { ...me.user, countryCode: e.target.value },
                      })
                    }
                    SelectProps={{
                      native: true,
                    }}
                  >
                    <option value="+1">+1 (USA/Canada)</option>
                    <option value="+44">+44 (UK)</option>
                    <option value="+91">+91 (India)</option>
                    <option value="+86">+86 (China)</option>
                    <option value="+81">+81 (Japan)</option>
                    <option value="+33">+33 (France)</option>
                    <option value="+49">+49 (Germany)</option>
                    <option value="+39">+39 (Italy)</option>
                    <option value="+34">+34 (Spain)</option>
                    <option value="+61">+61 (Australia)</option>
                    <option value="+55">+55 (Brazil)</option>
                    <option value="+234">+234 (Nigeria)</option>
                    <option value="+27">+27 (South Africa)</option>
                  </TextField>
                </Grid>
                <Grid item xs={7}>
                  <TextField
                    fullWidth
                    label="Phone Number"
                    placeholder="10 digit number"
                    value={me.user?.phone || ""}
                    helperText={
                      (me.user?.countryCode || "+91") === "+91"
                        ? "Expected 10 digits (India)"
                        : (me.user?.countryCode || "+91") === "+1"
                          ? "Expected 10 digits (US/Canada)"
                          : "6–15 digits"
                    }
                    onChange={(e) =>
                      setMe({
                        ...me,
                        user: {
                          ...me.user,
                          phone: e.target.value.replace(/\D/g, ""),
                        },
                      })
                    }
                  />
                </Grid>
              </Grid>
              <Button variant="contained" onClick={save}>
                Save
              </Button>
            </CardContent>
          </Card>
        </Grid>
      )}
      {tab === "password" && (
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6">Change Password</Typography>
              <TextField
                fullWidth
                type="password"
                label="Current Password"
                value={pw.currentPassword}
                onChange={(e) =>
                  setPw({ ...pw, currentPassword: e.target.value })
                }
                sx={{ my: 1 }}
              />
              <TextField
                fullWidth
                type="password"
                label="New Password"
                value={pw.newPassword}
                onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                sx={{ my: 1 }}
              />
              <Button variant="outlined" onClick={changePw}>
                Update Password
              </Button>
            </CardContent>
          </Card>
        </Grid>
      )}
      {tab === "history" && (
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6">My History</Typography>
              {inProgress.length > 0 && (
                <Card sx={{ mb: 2, bgcolor: "rgba(33,158,188,0.08)" }}>
                  <CardContent>
                    <Typography variant="subtitle1">Live OPD</Typography>
                    <Typography sx={{ mb: 1 }} color="text.secondary">
                      {new Date(inProgress[0].createdAt).toLocaleString()} •
                      Token {inProgress[0].token}
                    </Typography>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <Chip
                        size="small"
                        color="primary"
                        label={inProgress[0].doctorName || "Doctor"}
                      />
                      <Chip
                        size="small"
                        label={inProgress[0].doctorDepartment || "Department"}
                      />
                      {inProgress[0]?.rx?.meds && (
                        <Chip
                          size="small"
                          color="primary"
                          icon={<MedicationIcon />}
                          label={inProgress[0].rx.meds}
                        />
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
              {!!inProgress.length && (
                <>
                  <Typography sx={{ mt: 1, mb: 1 }} color="text.secondary">
                    Ongoing
                  </Typography>
                  <List>
                    {inProgress.map((h) => (
                      <ListItem
                        key={h._id}
                        divider
                        button
                        onClick={() =>
                          setExpandedId(expandedId === h._id ? null : h._id)
                        }
                      >
                        <ListItemText
                          primary={`${new Date(h.createdAt).toLocaleString()} • Token ${h.token} • ${h.status}`}
                          secondary={`${h.doctorName || "—"} • ${h.doctorDepartment || ""}`}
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
                                marginTop: 6,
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
                        {!h.rx && h.prescription && (
                          <div
                            style={{
                              display: "flex",
                              gap: 6,
                              flexWrap: "wrap",
                              marginTop: 6,
                            }}
                          >
                            <Chip
                              size="small"
                              icon={<NotesIcon />}
                              label={h.prescription}
                            />
                          </div>
                        )}
                        <Collapse
                          in={expandedId === h._id}
                          timeout="auto"
                          unmountOnExit
                          style={{ width: "100%", marginTop: 8 }}
                        >
                          <Divider sx={{ mb: 1 }} />
                          <Typography variant="subtitle2">Details</Typography>
                          <Typography color="text.secondary">
                            Priority: {h.priority || "normal"}
                          </Typography>
                          <Typography color="text.secondary">
                            Started:{" "}
                            {h.startedAt
                              ? new Date(h.startedAt).toLocaleString()
                              : "—"}
                          </Typography>
                          <Typography color="text.secondary">
                            Ended:{" "}
                            {h.endedAt
                              ? new Date(h.endedAt).toLocaleString()
                              : "—"}
                          </Typography>
                          <Typography color="text.secondary">
                            Duration: {h.durationMin || "—"} min
                          </Typography>
                          <Button
                            sx={{ mt: 1 }}
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetail(h);
                            }}
                          >
                            View full details
                          </Button>
                        </Collapse>
                      </ListItem>
                    ))}
                  </List>
                </>
              )}
              {!!queued.length && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography sx={{ mb: 1 }} color="text.secondary">
                    Queued
                  </Typography>
                  <List>
                    {queued.map((h) => (
                      <ListItem
                        key={h._id}
                        divider
                        button
                        onClick={() =>
                          setExpandedId(expandedId === h._id ? null : h._id)
                        }
                      >
                        <ListItemText
                          primary={`${new Date(h.createdAt).toLocaleString()} • Token ${h.token} • ${h.status}`}
                          secondary={`${h.doctorName || "—"} • ${h.doctorDepartment || ""}`}
                        />
                        <ListItemSecondaryAction>
                          <IconButton
                            edge="end"
                            color="error"
                            onClick={(e) => {
                              e.stopPropagation();
                              cancelAppt(h._id);
                            }}
                            title="Cancel appointment"
                          >
                            <CancelIcon />
                          </IconButton>
                        </ListItemSecondaryAction>
                        <Collapse
                          in={expandedId === h._id}
                          timeout="auto"
                          unmountOnExit
                          style={{ width: "100%", marginTop: 8 }}
                        >
                          <Divider sx={{ mb: 1 }} />
                          <Typography variant="subtitle2">Details</Typography>
                          <Typography color="text.secondary">
                            Priority: {h.priority || "normal"}
                          </Typography>
                          <Button
                            sx={{ mt: 1 }}
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetail(h);
                            }}
                          >
                            View full details
                          </Button>
                        </Collapse>
                      </ListItem>
                    ))}
                  </List>
                </>
              )}
              {!!completed.length && (
                <>
                  <Divider sx={{ my: 2 }} />
                  <Typography sx={{ mb: 1 }} color="text.secondary">
                    Completed
                  </Typography>
                  <List>
                    {completed.map((h) => (
                      <ListItem
                        key={h._id}
                        divider
                        button
                        onClick={() =>
                          setExpandedId(expandedId === h._id ? null : h._id)
                        }
                      >
                        <ListItemText
                          primary={`${new Date(h.createdAt).toLocaleString()} • Token ${h.token} • ${h.status}`}
                          secondary={`${h.doctorName || "—"} • ${h.doctorDepartment || ""}`}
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
                                marginTop: 6,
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
                        <Collapse
                          in={expandedId === h._id}
                          timeout="auto"
                          unmountOnExit
                          style={{ width: "100%", marginTop: 8 }}
                        >
                          <Divider sx={{ mb: 1 }} />
                          <Typography variant="subtitle2">Details</Typography>
                          <Typography color="text.secondary">
                            Priority: {h.priority || "normal"}
                          </Typography>
                          <Typography color="text.secondary">
                            Started:{" "}
                            {h.startedAt
                              ? new Date(h.startedAt).toLocaleString()
                              : "—"}
                          </Typography>
                          <Typography color="text.secondary">
                            Ended:{" "}
                            {h.endedAt
                              ? new Date(h.endedAt).toLocaleString()
                              : "—"}
                          </Typography>
                          <Typography color="text.secondary">
                            Duration: {h.durationMin || "—"} min
                          </Typography>
                          <Button
                            sx={{ mt: 1 }}
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDetail(h);
                            }}
                          >
                            View full details
                          </Button>
                        </Collapse>
                      </ListItem>
                    ))}
                  </List>
                </>
              )}
              <Dialog
                open={!!detail}
                onClose={() => setDetail(null)}
                fullWidth
                maxWidth="sm"
              >
                <DialogTitle>Appointment Details</DialogTitle>
                <DialogContent dividers>
                  {detail && (
                    <>
                      <Typography variant="subtitle2">Doctor</Typography>
                      <Typography sx={{ mb: 1 }}>
                        {detail.doctorName || "—"} •{" "}
                        {detail.doctorDepartment || ""}
                      </Typography>
                      {detail.doctorEmail && (
                        <Typography color="text.secondary" sx={{ mb: 1 }}>
                          Email: {detail.doctorEmail}
                        </Typography>
                      )}
                      {(detail.doctorUnit || detail.doctorRoom) && (
                        <Typography color="text.secondary" sx={{ mb: 1 }}>
                          {[detail.doctorUnit, detail.doctorRoom]
                            .filter(Boolean)
                            .join(" • ")}
                        </Typography>
                      )}
                      <Typography variant="subtitle2">Token</Typography>
                      <Typography sx={{ mb: 1 }}>{detail.token}</Typography>
                      <Typography variant="subtitle2">Status</Typography>
                      <Typography sx={{ mb: 1 }}>{detail.status}</Typography>
                      <Typography variant="subtitle2">Created</Typography>
                      <Typography sx={{ mb: 1 }}>
                        {new Date(detail.createdAt).toLocaleString()}
                      </Typography>
                      <Typography variant="subtitle2">Duration</Typography>
                      <Typography sx={{ mb: 1 }}>
                        {detail.durationMin || "—"} min
                      </Typography>
                      <Typography variant="subtitle2">Prescription</Typography>
                      <div
                        style={{
                          display: "flex",
                          gap: 6,
                          flexWrap: "wrap",
                          marginTop: 6,
                        }}
                      >
                        {detail?.rx?.meds && (
                          <Chip
                            size="small"
                            color="primary"
                            icon={<MedicationIcon />}
                            label={detail.rx.meds}
                          />
                        )}
                        {detail?.rx?.dosage && (
                          <Chip
                            size="small"
                            color="warning"
                            icon={<SpeedIcon />}
                            label={`@ ${detail.rx.dosage}`}
                          />
                        )}
                        {detail?.rx?.duration && (
                          <Chip
                            size="small"
                            color="success"
                            icon={<HourglassBottomIcon />}
                            label={`for ${detail.rx.duration}`}
                          />
                        )}
                        {detail?.rx?.notes && (
                          <Chip
                            size="small"
                            icon={<NotesIcon />}
                            label={detail.rx.notes}
                          />
                        )}
                      </div>
                    </>
                  )}
                </DialogContent>
                <DialogActions>
                  <Button
                    onClick={() => {
                      const w = window.open("", "_blank");
                      if (!w) return;
                      const html = `
                <html><head><title>Prescription</title></head>
                <body>
                  <h3>Prescription</h3>
                  <p><strong>Doctor:</strong> ${detail?.doctorName || ""} (${detail?.doctorDepartment || ""})</p>
                  <p><strong>Token:</strong> ${detail?.token || ""}</p>
                  <p><strong>Date:</strong> ${detail?.createdAt ? new Date(detail.createdAt).toLocaleString() : ""}</p>
                  <p><strong>Meds:</strong> ${detail?.rx?.meds || "-"}</p>
                  <p><strong>Dosage:</strong> ${detail?.rx?.dosage || "-"}</p>
                  <p><strong>Duration:</strong> ${detail?.rx?.duration || "-"}</p>
                  <p><strong>Notes:</strong> ${detail?.rx?.notes || "-"}</p>
                </body></html>`;
                      w.document.write(html);
                      w.document.close();
                      w.print();
                    }}
                  >
                    Print
                  </Button>
                  <Button onClick={() => setDetail(null)}>Close</Button>
                </DialogActions>
              </Dialog>
            </CardContent>
          </Card>
        </Grid>
      )}
      {tab === "book" && (
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6">Book Appointment Slot</Typography>
              <div style={{ margin: "8px 0" }}>
                <Typography variant="caption" color="text.secondary">
                  Doctor
                </Typography>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  style={{
                    display: "block",
                    width: "100%",
                    padding: "10px",
                    borderRadius: 6,
                    border: "1px solid rgba(0,0,0,0.23)",
                  }}
                >
                  <option value=""></option>
                  {doctors.map((d) => (
                    <option value={d.id} key={d.id}>
                      {d.name} • {d.department}
                    </option>
                  ))}
                </select>
              </div>
              {!!selectedDoctor && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mb: 1 }}
                >
                  {selectedDoctor.unit ? `Unit: ${selectedDoctor.unit}` : ""}{" "}
                  {selectedDoctor.room ? `• Room: ${selectedDoctor.room}` : ""}
                </Typography>
              )}
              <TextField
                fullWidth
                type="date"
                label="Filter by date"
                InputLabelProps={{ shrink: true }}
                value={slotDate}
                onChange={(e) => setSlotDate(e.target.value)}
                sx={{ my: 1 }}
              />
              <List>
                {slots
                  .filter(
                    (s) =>
                      !slotDate ||
                      new Date(s.date).toISOString().slice(0, 10) === slotDate,
                  )
                  .map((s) => (
                    <ListItem key={s._id || s.id} divider>
                      <ListItemText
                        primary={`${new Date(s.date).toLocaleDateString()} • ${s.start}-${s.end}`}
                        secondary={
                          s.booked
                            ? s.priceTotal
                              ? `Booked • Fee ₹${s.priceTotal} (${s.priceBase || 0} + ${s.priceGst || 0} GST)`
                              : "Booked"
                            : "Available"
                        }
                      />
                      <ListItemSecondaryAction>
                        {!s.booked && (
                          <IconButton
                            edge="end"
                            color="primary"
                            onClick={() => book(s._id || s.id)}
                            title="Book"
                          >
                            <EventAvailableIcon />
                          </IconButton>
                        )}
                        {s.booked && (
                          <IconButton
                            edge="end"
                            color="error"
                            onClick={() => cancel(s._id || s.id)}
                            title="Cancel booking"
                          >
                            <CancelIcon />
                          </IconButton>
                        )}
                      </ListItemSecondaryAction>
                    </ListItem>
                  ))}
                {doctorId &&
                  slots.filter(
                    (s) =>
                      !s.booked &&
                      (!slotDate ||
                        new Date(s.date).toISOString().slice(0, 10) ===
                          slotDate),
                  ).length === 0 && (
                    <Typography color="text.secondary">
                      No available slots
                    </Typography>
                  )}
              </List>
              <Typography variant="caption" color="text.secondary">
                Tip: Filter by date and choose a doctor to narrow available
                slots.
              </Typography>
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
              <Dialog
                open={!!ticketInfo}
                onClose={() => setTicketInfo(null)}
                fullWidth
                maxWidth="sm"
              >
                <DialogTitle>OPD Ticket</DialogTitle>
                <DialogContent dividers>
                  {!!ticketInfo && (
                    <>
                      <Typography variant="subtitle2">Doctor</Typography>
                      <Typography sx={{ mb: 1 }}>
                        {ticketInfo.doctorName || "—"} •{" "}
                        {ticketInfo.doctorDepartment || ""}
                      </Typography>
                      <Typography variant="subtitle2">Token</Typography>
                      <Typography sx={{ mb: 1 }}>{ticketInfo.token}</Typography>
                      <Typography variant="subtitle2">Fees</Typography>
                      <Typography sx={{ mb: 1 }}>
                        Base: ₹{ticketInfo.feeBase} • GST 18%: ₹
                        {ticketInfo.feeGst} • Total: ₹{ticketInfo.feeTotal}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        PriceType:{" "}
                        {ticketInfo.priceType?.toUpperCase?.() || "OPD"} •
                        Currency: {ticketInfo.currency || "INR"}
                      </Typography>
                    </>
                  )}
                </DialogContent>
                <DialogActions>
                  <Button
                    onClick={() => {
                      const w = window.open("", "_blank");
                      if (!w) return;
                      const d = ticketInfo;
                      const html = `
                  <html><head><title>OPD Ticket</title></head>
                  <body>
                    <h3>OPD Ticket</h3>
                    <p><strong>Doctor:</strong> ${d?.doctorName || ""} (${d?.doctorDepartment || ""})</p>
                    <p><strong>Token:</strong> ${d?.token || ""}</p>
                    <p><strong>Date:</strong> ${d?.createdAt ? new Date(d.createdAt).toLocaleString() : new Date().toLocaleString()}</p>
                    <p><strong>Patient:</strong> ${me?.user?.name || ""} (${me?.user?.email || ""})</p>
                    <p><strong>Fees:</strong> ₹${d?.feeBase} + ₹${d?.feeGst} GST = <strong>₹${d?.feeTotal}</strong></p>
                  </body></html>`;
                      w.document.write(html);
                      w.document.close();
                      w.print();
                    }}
                  >
                    Print Ticket
                  </Button>
                  <Button onClick={() => setTicketInfo(null)}>Close</Button>
                </DialogActions>
              </Dialog>
            </CardContent>
          </Card>
        </Grid>
      )}
      {tab === "ticket" && (
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6">Generate OPD Ticket</Typography>
              <div style={{ margin: "8px 0" }}>
                <Typography variant="caption" color="text.secondary">
                  Select Doctor
                </Typography>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  style={{
                    display: "block",
                    width: "100%",
                    padding: "10px",
                    borderRadius: 6,
                    border: "1px solid rgba(0,0,0,0.23)",
                  }}
                >
                  <option value=""></option>
                  {doctors.map((d) => {
                    const full = (d.opdRemaining ?? 0) <= 0;
                    return (
                      <option value={d.id} key={d.id} disabled={full}>
                        {d.name} • {d.department}
                        {full ? " • FULL" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div
                style={{
                  display: "flex",
                  gap: 6,
                  marginTop: 8,
                  marginBottom: 8,
                }}
              >
                <Button
                  size="small"
                  variant={
                    (me?.user?._ticketMethod || "email") === "email"
                      ? "contained"
                      : "outlined"
                  }
                  onClick={() =>
                    setMe((m) => ({
                      ...(m || {}),
                      user: { ...(m?.user || {}), _ticketMethod: "email" },
                    }))
                  }
                >
                  Email
                </Button>
                <Button
                  size="small"
                  variant={
                    (me?.user?._ticketMethod || "email") === "phone"
                      ? "contained"
                      : "outlined"
                  }
                  onClick={() =>
                    setMe((m) => ({
                      ...(m || {}),
                      user: { ...(m?.user || {}), _ticketMethod: "phone" },
                    }))
                  }
                >
                  Phone
                </Button>
              </div>
              {(me?.user?._ticketMethod || "email") === "email" ? (
                <TextField
                  fullWidth
                  label="Your Email"
                  value={me?.user?.email || ""}
                  onChange={(e) =>
                    setMe((m) => ({
                      ...(m || {}),
                      user: { ...(m?.user || {}), email: e.target.value },
                    }))
                  }
                  sx={{ my: 1 }}
                />
              ) : (
                <Grid container spacing={1} sx={{ my: 0.5 }}>
                  <Grid item xs={5}>
                    <TextField
                      fullWidth
                      select
                      label="Country Code"
                      value={me?.user?.countryCode || "+91"}
                      onChange={(e) =>
                        setMe((m) => ({
                          ...(m || {}),
                          user: {
                            ...(m?.user || {}),
                            countryCode: e.target.value,
                          },
                        }))
                      }
                      SelectProps={{ native: true }}
                    >
                      <option value="+1">+1 (USA/Canada)</option>
                      <option value="+44">+44 (UK)</option>
                      <option value="+91">+91 (India)</option>
                      <option value="+61">+61 (Australia)</option>
                      <option value="+81">+81 (Japan)</option>
                    </TextField>
                  </Grid>
                  <Grid item xs={7}>
                    <TextField
                      fullWidth
                      label="Phone Number"
                      value={me?.user?.phone || ""}
                      onChange={(e) =>
                        setMe((m) => ({
                          ...(m || {}),
                          user: { ...(m?.user || {}), phone: e.target.value },
                        }))
                      }
                      placeholder="Digits only"
                    />
                  </Grid>
                </Grid>
              )}
              <TextField
                fullWidth
                label="Name"
                value={me?.user?.name || ""}
                onChange={(e) =>
                  setMe((m) => ({
                    ...m,
                    user: { ...(m?.user || {}), name: e.target.value },
                  }))
                }
                sx={{ my: 1 }}
              />
              <TextField
                fullWidth
                label="Age"
                value={me?.patient?.age || ""}
                onChange={(e) =>
                  setMe((m) => ({
                    ...m,
                    patient: { ...(m?.patient || {}), age: e.target.value },
                  }))
                }
                sx={{ my: 1 }}
              />
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  margin: "8px 0",
                }}
              >
                <input id="emg" type="checkbox" />
                <label htmlFor="emg">Emergency</label>
              </div>
              <Button
                variant="contained"
                onClick={async () => {
                  try {
                    if (!doctorId) return;
                    const isEm = document.getElementById("emg")?.checked;
                    const selected = doctors.find((d) => d.id === doctorId);
                    if (!isEm && (selected?.opdRemaining ?? 0) <= 0) {
                      setToast({
                        open: true,
                        msg: "Selected doctor OPD slots are full for today",
                        severity: "error",
                      });
                      return;
                    }
                    const method = me?.user?._ticketMethod || "email";
                    const payload = {
                      doctorId,
                      priority: isEm ? "emergency" : "normal",
                      name: me?.user?.name,
                      age: me?.patient?.age,
                    };
                    if (method === "email" && me?.user?.email) {
                      payload.email = me.user.email.trim();
                    } else if (method === "phone" && me?.user?.phone) {
                      payload.phone = String(me.user.phone).replace(/\D/g, "");
                      payload.countryCode = me?.user?.countryCode || "+91";
                    }
                    const r = await api.post("/api/queue/ticket", payload);
                    setTicketInfo(r.data);
                    setToast({
                      open: true,
                      msg: `Ticket created. Your token is ${r.data?.token ?? "-"}`,
                      severity: "success",
                    });
                  } catch (e) {
                    setToast({
                      open: true,
                      msg:
                        e?.response?.data?.error || "Failed to create ticket",
                      severity: "error",
                    });
                  }
                }}
              >
                Get Ticket
              </Button>
            </CardContent>
          </Card>
        </Grid>
      )}
    </Grid>
  );
}
