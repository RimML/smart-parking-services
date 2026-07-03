const mongoose = require('mongoose');

const serviceBookingSchema = new mongoose.Schema({
  clientId:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  serviceId:        { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  parkingBookingId: { type: mongoose.Schema.Types.ObjectId, required: true },
  parkingId:        { type: mongoose.Schema.Types.ObjectId, ref: 'Parking', required: true },
  assignedEmployeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  scheduledAt:      { type: Date, required: true },
  priceSnapshot:    { type: Number, required: true },
  durationSnapshot: { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled', 'no_show'],
    default: 'pending'
  },
  clientNotes:        { type: String, trim: true },
  employeeNotes:      { type: String, trim: true },
  startedAt:          { type: Date, default: null },
  completedAt:        { type: Date, default: null },
  cancellationReason: { type: String },
  reviewSubmitted:    { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('ServiceBooking', serviceBookingSchema);
