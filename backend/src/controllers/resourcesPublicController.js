import Resource from '../models/Resource.js';

export async function listPublicResources(_req, res) {
  const beds = await Resource.find({ type: 'bed' })
    .select('subtype status metadata')
    .lean();
  const oxygen = await Resource.findOne({ type: 'oxygen' }).lean();
  const ventilators = await Resource.findOne({ type: 'ventilator' }).lean();
  res.json({
    beds: beds.map(b => ({
      id: b._id.toString(),
      subtype: b.subtype,
      status: b.status,
      bedNumber: b.metadata?.bedNumber || null,
      ward: b.metadata?.ward || null,
      roomNo: b.metadata?.roomNo || null,
      oxygenLine: !!b.metadata?.oxygenLine,
      ventilatorAttached: !!b.metadata?.ventilatorAttached,
      oxygenTank: typeof b.metadata?.oxygenTank !== 'undefined' ? b.metadata.oxygenTank : null,
      oxygenFlowRate: typeof b.metadata?.oxygenFlowRate !== 'undefined' ? b.metadata.oxygenFlowRate : null,
      oxygenPort: b.metadata?.oxygenPort || null,
      assignedTo: b.metadata?.assignedTo ? {
        name: b.metadata.assignedTo.name || null,
        email: b.metadata.assignedTo.email || null,
        age: b.metadata.assignedTo.age || null,
        doctor: b.metadata.assignedTo.doctor || null
      } : null,
      history: Array.isArray(b.metadata?.history) ? b.metadata.history : []
    })),
    oxygen: oxygen ? { quantity: oxygen.quantity, unit: oxygen.metadata?.unit, updatedAt: oxygen.updatedAt, metadata: oxygen.metadata || {} } : null,
    ventilators: ventilators ? { quantity: ventilators.quantity, unit: ventilators.metadata?.unit, updatedAt: ventilators.updatedAt, metadata: ventilators.metadata || {} } : null
  });
}
