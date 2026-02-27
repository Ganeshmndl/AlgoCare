import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import api from "../lib/api.js";
import { getSocket } from "../lib/socket.js";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Box from "@mui/material/Box";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";

export default function OpdDoctor() {
  const { id } = useParams();
  const [overview, setOverview] = useState(null);
  const [queue, setQueue] = useState(null);
  const nav = useNavigate();
  const colorFor = (d) => {
    if (d === "Emergency") return "#ef4444";
    if (d === "ICU") return "#7c3aed";
    if (d === "Cardiology") return "#fb7185";
    if (d === "Neurology") return "#06b6d4";
    if (d === "Orthopedics") return "#22c55e";
    if (d === "General Medicine") return "#0ea5a4";
    return "#219ebc";
  };
  useEffect(() => {
    if (!id) return;
    api.get(`/api/doctors/${id}`).then((r) => setOverview(r.data));
    api.get(`/api/queue/doctor/${id}`).then((r) => setQueue(r.data));
    const s = getSocket();
    const onQ = (data) => setQueue(data);
    const onDoc = (card) => {
      if (card?.id !== id) return;
      setOverview((o) => ({
        ...(o || {}),
        currentToken: card.currentToken,
        available: card.available,
        queueLength: card.queueLength,
        avgT: card.avgT,
      }));
      // refresh both queue and overview so Past Completed updates live
      api
        .get(`/api/queue/doctor/${id}`)
        .then((r) => setQueue(r.data))
        .catch(() => {});
      api
        .get(`/api/doctors/${id}`)
        .then((r) => setOverview(r.data))
        .catch(() => {});
    };
    s.emit("join:doctor", id);
    s.on("queue:update", onQ);
    s.on("doctor:update", onDoc);
    return () => {
      s.emit("leave:doctor", id);
      s.off("queue:update", onQ);
      s.off("doctor:update", onDoc);
    };
  }, [id]);
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  // Tab navigation across Current / Queue / Past
  const [tab, setTab] = useState("queue");
  // refs kept for potential smooth scroll, but content toggles with tabs
  const refCurrent = useRef(null);
  const refQueue = useRef(null);
  const refPast = useRef(null);
  const current = (queue?.queue || []).find((a) => a.status === "in_progress");
  const startedMs = current?.startedAt
    ? new Date(current.startedAt).getTime()
    : null;
  const elapsed = startedMs
    ? Math.max(0, Math.floor((Date.now() - startedMs) / 1000))
    : 0;
  const fmt = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const statusText = overview?.available
    ? current
      ? current.pausedAt
        ? `On Break: Token ${current.token}`
        : `In progress: Token ${current.token}`
      : "Waiting to call next"
    : "Off duty";
  const currentStartedAt = current?.startedAt
    ? new Date(current.startedAt)
    : null;
  const currentCreatedAt = current?.createdAt
    ? new Date(current.createdAt)
    : null;
  return (
    <Card
      sx={{
        borderLeft: overview?.department
          ? `4px solid ${colorFor(overview.department)}`
          : undefined,
      }}
    >
      <CardContent>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 2,
            mb: 1,
          }}
        >
          <div>
            <Typography variant="h5" gutterBottom>
              {overview?.name} • {overview?.department}
            </Typography>
            <Typography color="text.secondary">
              Current Token: {overview?.currentToken || 0} • Avg T:{" "}
              {queue?.T ?? "-"} min
            </Typography>
            <Typography
              color={overview?.available ? "success.main" : "text.secondary"}
            >
              {statusText}
              {current?.startedAt && !current?.pausedAt
                ? ` • Elapsed ${fmt(elapsed)}`
                : ""}
            </Typography>
            {(overview?.room || overview?.unit || overview?.email) && (
              <Typography color="text.secondary">
                {[overview?.email, overview?.unit, overview?.room]
                  .filter(Boolean)
                  .join(" • ")}
              </Typography>
            )}
          </div>
          <div style={{ textAlign: "right" }}>
            <Typography variant="h6">{now.toLocaleDateString()}</Typography>
            <Typography sx={{ fontSize: 28, fontWeight: 600 }}>
              {now.toLocaleTimeString()}
            </Typography>
          </div>
        </Box>
        <Divider sx={{ mb: 1 }} />
        {/* Navigation between Current / Queue / Past */}
        <Tabs
          value={tab}
          onChange={(_e, v) => setTab(v)}
          variant="scrollable"
          allowScrollButtonsMobile
          sx={{ mb: 1 }}
        >
          <Tab value="current" label="Current" />
          <Tab value="queue" label="Queue" />
          <Tab value="past" label="Past" />
        </Tabs>
        <div
          style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}
        >
          {overview?.department && (
            <Chip
              size="small"
              color="primary"
              label={overview.department}
              onClick={() =>
                nav(`/opd?dept=${encodeURIComponent(overview.department)}`)
              }
            />
          )}
          <Chip size="small" label="Back to OPD" onClick={() => nav("/opd")} />
        </div>
        {/* Prominent Current Patient panel */}
        <div ref={refCurrent} />
        {current && tab === "current" && (
          <Box
            sx={{
              mb: 2,
              p: 2,
              borderRadius: 1,
              background: current.pausedAt
                ? "rgba(234, 179, 8, 0.15)"
                : "rgba(34,197,94,0.12)",
            }}
          >
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {current.pausedAt ? "On Break" : "In Progress"} • Token{" "}
              {current.token}
            </Typography>
            <Typography sx={{ mt: 0.5 }}>
              {current.patientName || "-"} • {current.patientEmail || "-"}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {currentStartedAt
                ? `Started ${currentStartedAt.toLocaleTimeString()} • `
                : ""}
              {!current?.pausedAt ? `Elapsed ${fmt(elapsed)}` : "Paused"}
              {currentCreatedAt
                ? ` • Created ${currentCreatedAt.toLocaleTimeString()}`
                : ""}
            </Typography>
          </Box>
        )}
        <div ref={refQueue} />
        {tab === "queue" && (
          <Table size="small" sx={{ overflowX: "auto", display: "block" }}>
            <TableHead>
              <TableRow>
                <TableCell>Token</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>Email / Phone</TableCell>
                <TableCell>Age</TableCell>
                <TableCell>ETA</TableCell>
                <TableCell>Duration</TableCell>
                <TableCell>Created</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(queue?.queue || []).map((a, idx) => {
                const eta = a.etaMin;
                const contact =
                  a.patientEmail ||
                  (a.patientPhone
                    ? `${a.patientCountryCode || ""} ${a.patientPhone}`.trim()
                    : "-");
                return (
                  <TableRow
                    key={`${a.token}-${a.patientEmail}-${idx}`}
                    sx={{
                      backgroundColor:
                        a.status === "in_progress"
                          ? "rgba(34,197,94,0.08)"
                          : a.priority === "emergency"
                            ? "rgba(239,68,68,0.08)"
                            : "transparent",
                    }}
                  >
                    <TableCell>{a.token}</TableCell>
                    <TableCell>
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: 12,
                          background:
                            a.status === "queued"
                              ? "rgba(2,48,71,0.08)"
                              : a.status === "in_progress"
                                ? "rgba(34,197,94,0.15)"
                                : "rgba(148,163,184,0.2)",
                          fontSize: 12,
                        }}
                      >
                        {a.status}
                      </span>
                    </TableCell>
                    <TableCell>{a.patientName || "-"}</TableCell>
                    <TableCell>{contact}</TableCell>
                    <TableCell>
                      {typeof a.patientAge !== "undefined" ? a.patientAge : "-"}
                    </TableCell>
                    <TableCell>{eta ?? "-"}</TableCell>
                    <TableCell>{"-"}</TableCell>
                    <TableCell>
                      {a.createdAt
                        ? new Date(a.createdAt).toLocaleString()
                        : "-"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        {/* Past completed, grouped by date (hidden until Past is selected) */}
        <Divider sx={{ my: 2 }} />
        <div ref={refPast} />
        {tab === "past" && (
          <>
            <Typography variant="h6" gutterBottom>
              Past Completed
            </Typography>
            <div>
              {Array.from(
                Object.entries(
                  (
                    (overview?.appointments || []).filter(
                      (a) => a.status === "completed",
                    ) || []
                  ).reduce((acc, a) => {
                    const k = new Date(
                      a.endedAt || a.createdAt,
                    ).toLocaleDateString();
                    (acc[k] ||= []).push(a);
                    return acc;
                  }, {}),
                ),
              )
                .sort((a, b) => new Date(b[0]) - new Date(a[0]))
                .map(([day, items]) => (
                  <Box key={day} sx={{ mb: 1.5 }}>
                    <Typography sx={{ fontWeight: 600, fontSize: 14, mb: 0.5 }}>
                      {day}
                    </Typography>
                    <Table
                      size="small"
                      sx={{ overflowX: "auto", display: "block" }}
                    >
                      <TableHead>
                        <TableRow>
                          <TableCell>Time</TableCell>
                          <TableCell>Token</TableCell>
                          <TableCell>Email</TableCell>
                          <TableCell>Duration</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {items
                          .sort(
                            (a, b) =>
                              new Date(b.endedAt || b.createdAt) -
                              new Date(a.endedAt || a.createdAt),
                          )
                          .map((x) => (
                            <TableRow key={x._id}>
                              <TableCell>
                                {new Date(
                                  x.endedAt || x.createdAt,
                                ).toLocaleTimeString()}
                              </TableCell>
                              <TableCell>{x.token}</TableCell>
                              <TableCell>{x.patientEmail}</TableCell>
                              <TableCell>
                                {x.durationMin ? `${x.durationMin} min` : "-"}
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </Box>
                ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
