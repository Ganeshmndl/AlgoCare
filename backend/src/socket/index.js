import { Server } from "socket.io";

let ioInstance = null;

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: "*", methods: ["GET", "POST"] },
  });
  io.on("connection", (socket) => {
    socket.on("join:doctor", (doctorId) => {
      socket.join(`doctor:${doctorId}`);
    });
    socket.on("leave:doctor", (doctorId) => {
      socket.leave(`doctor:${doctorId}`);
    });
    // join patient rooms by email and phone for live updates
    socket.on("join:patient", ({ email, phone }) => {
      if (email) socket.join(`patient:email:${email}`);
      if (phone) socket.join(`patient:phone:${phone}`);
    });
    socket.on("leave:patient", ({ email, phone }) => {
      if (email) socket.leave(`patient:email:${email}`);
      if (phone) socket.leave(`patient:phone:${phone}`);
    });
  });
  ioInstance = io;
  return io;
}

export function emitQueueUpdate(doctorId, data) {
  if (!ioInstance) return;
  ioInstance.to(`doctor:${doctorId}`).emit("queue:update", data);
}

export function broadcastPulse(pulse) {
  if (!ioInstance) return;
  ioInstance.emit("pulse:update", pulse);
}

export function emitDoctorUpdate(card) {
  if (!ioInstance) return;
  ioInstance.emit("doctor:update", card);
}

export function broadcastResourcesDirty() {
  if (!ioInstance) return;
  ioInstance.emit("resources:dirty");
}

export function emitSlotsUpdate(doctorId) {
  if (!ioInstance) return;
  ioInstance.emit("slots:update", { doctorId });
}

export function emitPatientUpdate({ email, phone, payload }) {
  if (!ioInstance) return;
  if (email)
    ioInstance.to(`patient:email:${email}`).emit("patient:update", payload);
  if (phone)
    ioInstance.to(`patient:phone:${phone}`).emit("patient:update", payload);
}
