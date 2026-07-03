const mongoose = require('mongoose');

const serviceReviewSchema = new mongoose.Schema({
  clientId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceBooking', required: true, unique: true },
  rating:    { type: Number, required: true, min: 1, max: 5 },
  comment:   { type: String, trim: true }
}, { timestamps: true });

module.exports = mongoose.model('ServiceReview', serviceReviewSchema);
