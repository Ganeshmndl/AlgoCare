import { getLastCompletedDurations, getQueueForDoctor } from '../repositories/appointmentRepo.js';

export async function computeMovingAverageETA(doctorId) {
  const durations = await getLastCompletedDurations(doctorId, 5);
  const T =
    durations.length > 0
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : 10;
  let queue = await getQueueForDoctor(doctorId);
  const inProg = queue.filter(e => e.status === 'in_progress');
  if (inProg.length > 1) {
    const keep = inProg
      .map((e, i) => ({ e, i }))
      .sort((a, b) => {
        const t1 = a.e.startedAt ? new Date(a.e.startedAt).getTime() : 0;
        const t2 = b.e.startedAt ? new Date(b.e.startedAt).getTime() : 0;
        return t2 - t1;
      })[0].e;
    queue = queue.filter(e => e.status !== 'in_progress' || e._id?.toString?.() === keep._id?.toString?.());
  }
  const result = queue.map((entry, idx) => ({
    token: entry.token,
    status: entry.status,
    priority: entry.priority,
    patientEmail: entry.patientEmail,
    patientName: entry.patientName,
    patientAge: entry.patientAge,
    createdAt: entry.createdAt,
    startedAt: entry.startedAt,
    pausedAt: entry.pausedAt,
    etaMin: Math.max(0, T * idx)
  }));
  return { T, queue: result };
}

export function estimateForPosition(T, position) {
  return Math.max(0, T * (position - 1));
}
