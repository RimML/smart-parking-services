const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
  name:        { type: String, required: [true, 'Le nom est obligatoire'], trim: true, maxlength: 100 },
  category:    { type: String, required: true, enum: ['wash', 'oil_change', 'maintenance', 'inflation', 'inspection'] },
  subtype:     { type: String, required: true, enum: ['simple','complete','premium','standard','synthetic','full_synthetic','brakes','filters','tires','full_check','check_only','adjust','quick_check','full_inspection'] },
  description: { type: String, trim: true, maxlength: 500 },
  price:       { type: Number, required: true, min: 0 },
  duration:    { type: Number, required: true, min: 5 },
  parkingId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Parking', required: true },
  companyId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  maxSimultaneous: { type: Number, default: 1, min: 1 },
  availableFrom:   { type: String, default: '08:00' },
  availableTo:     { type: String, default: '20:00' },
  isActive:        { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Service', serviceSchema);
