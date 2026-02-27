import { useEffect, useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import api from "../lib/api.js";

export default function DoctorDetailDialog({ open, onClose, doctor }) {
  const [overview, setOverview] = useState(null);
  const [queue, setQueue] = useState(null);
  useEffect(() => {
    if (!open || !doctor) return;
    api.get(`/api/doctors/${doctor.id}`).then((r) => setOverview(r.data));
    api.get(`/api/queue/doctor/${doctor.id}`).then((r) => setQueue(r.data));
  }, [open, doctor]);
  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        {doctor?.name} • {doctor?.department}
      </DialogTitle>
      <DialogContent dividers>
        {overview && (
          <>
            <Typography color="text.secondary" sx={{ mb: 1 }}>
              Current Token: {overview.currentToken || 0} • Avg T:{" "}
              {queue?.T ?? "-"} min
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Token</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Age</TableCell>
                  <TableCell>Senior</TableCell>
                  <TableCell>ETA</TableCell>
                  <TableCell>Duration</TableCell>
                  <TableCell>Created</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(overview.appointments || []).map((a) => {
                  const eta = queue?.queue?.find(
                    (x) => x.token === a.token,
                  )?.etaMin;
                  return (
                    <TableRow key={a._id}>
                      <TableCell>{a.token}</TableCell>
                      <TableCell>{a.status}</TableCell>
                      <TableCell>{a.patientName || "-"}</TableCell>
                      <TableCell>{a.patientEmail}</TableCell>
                      <TableCell>{a.patientAge ?? "-"}</TableCell>
                      <TableCell>{a.isSenior ? "Yes" : "No"}</TableCell>
                      <TableCell>{eta ?? "-"}</TableCell>
                      <TableCell>
                        {a.durationMin ? `${a.durationMin} min` : "-"}
                      </TableCell>
                      <TableCell>
                        {new Date(a.createdAt).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
