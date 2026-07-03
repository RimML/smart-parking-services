const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  email:    { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, select: false },
  phone:    { type: String },
  role:     { type: String, enum: ['client', 'company', 'employee', 'super_admin'], default: 'client' },
  // Champs client
  vehiclePlate: { type: String },
  vehicleType:  { type: String },
  // Champs company
  address: { type: String },
  siret:   { type: String },
  // Champs employee
  parkingId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Parking' },
  position:    { type: String },
  permissions: [{ type: String }],
  isApproved: { type: Boolean, default: false }
}, { timestamps: true });

// Hash mot de passe avant sauvegarde
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// Comparer les mots de passe
userSchema.methods.comparePassword = async function(candidat) {
  return bcrypt.compare(candidat, this.password);
};

module.exports = mongoose.model('User', userSchema);
