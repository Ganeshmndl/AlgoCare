import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Button from "@mui/material/Button";
import Grid from "@mui/material/Grid";
import { getSocket } from "../lib/socket.js";
import api from "../lib/api.js";
import { motion } from "framer-motion";
import Chip from "@mui/material/Chip";
import { getStoredAuth } from "../lib/auth.js";

export default function QueueStatus() {
  const { doctorId } = useParams();
  const [queue, setQueue] = useState({ T: 0, queue: [] });
  const { user } = getStoredAuth();

  useEffect(() => {
    const fetchData = async () => {
      const r = await api.get(`/api/queue/doctor/${doctorId}`);
      setQueue(r.data);
    };
    fetchData();
    const s = getSocket();
    s.emit("join:doctor", doctorId);
    s.on("queue:update", (data) => {
      setQueue(data);
    });
    return () => {
      s.emit("leave:doctor", doctorId);
      s.off("queue:update");
    };
  }, [doctorId]);

  const callNext = async () => {
    await api.post(`/api/queue/doctor/${doctorId}/call-next`);
  };
  const seniorQueued =
    (queue.queue || []).some((q) => q.priority === "senior" && q.status === "queued");

  return (
    <Grid container spacing={2}>
      <Grid item xs={12} md={6}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Live Queue
            </Typography>
            <Typography color="text.secondary">
              Average T: {queue.T} min
            </Typography>
            {seniorQueued && (
              <Typography sx={{ mt: 1, p: 1, borderLeft: '4px solid #f59e0b', bgcolor: '#fef3c7', borderRadius: 1 }} color="#92400e">
                Senior citizen ticket booked — giving priority for the next turn.
              </Typography>
            )}
            <List>
              {queue.queue.map((q) => (
                <motion.div
                  key={q.token}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <ListItem divider>
                    <ListItemText
                      primary={
                        <>
                          Token {q.token}{" "}
                          {q.priority === "emergency" && (
                            <Chip
                              size="small"
                              color="error"
                              label="Emergency"
                              sx={{ ml: 1 }}
                            />
                          )}
                          {q.isSenior && (
                            <Chip
                              size="small"
                              color="warning"
                              label="Senior Citizen"
                              sx={{ ml: 1 }}
                            />
                          )}
                        </>
                      }
                      secondary={`ETA: ${q.etaMin} min • ${q.status}`}
                    />
                  </ListItem>
                </motion.div>
              ))}
            </List>
          </CardContent>
        </Card>
      </Grid>
      <Grid item xs={12} md={6}>
        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Doctor Controls
            </Typography>
            {user && (user.role === "doctor" || user.role === "admin") ? (
              <Button variant="contained" color="secondary" onClick={callNext}>
                Call Next
              </Button>
            ) : (
              <Typography color="text.secondary">
                Login as Doctor to control the queue
              </Typography>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}
