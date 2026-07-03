const ServiceBooking = require('../models/ServiceBooking');
const Service        = require('../models/Service');
const ServiceReview  = require('../models/ServiceReview');

const TRANSITIONS = {
  pending:     ['confirmed','cancelled'],
  confirmed:   ['in_progress','cancelled','no_show'],
  in_progress: ['completed','cancelled'],
  completed: [], cancelled: [], no_show: []
};

// POST /api/service-bookings - Créer une réservation (Client)
exports.createServiceBooking = async (req, res) => {
  try {
    const { serviceId, parkingBookingId, parkingId, scheduledAt, clientNotes } = req.body;
    const service = await Service.findById(serviceId);
    if (!service || !service.isActive) return res.status(404).json({ success: false, message: 'Service indisponible' });
    if (service.parkingId.toString() !== parkingId) return res.status(400).json({ success: false, message: 'Service non disponible dans ce parking' });

    const dateChoisie = new Date(scheduledAt);
    const hh = String(dateChoisie.getHours()).padStart(2,'0');
    const mm = String(dateChoisie.getMinutes()).padStart(2,'0');
    const heure = `${hh}:${mm}`;
    if (heure < service.availableFrom || heure > service.availableTo) {
      return res.status(400).json({ success: false, message: `Service disponible entre ${service.availableFrom} et ${service.availableTo}` });
    }

    const concurrent = await ServiceBooking.countDocuments({
      serviceId, status: { $in: ['pending','confirmed','in_progress'] },
      scheduledAt: { $gte: dateChoisie, $lt: new Date(dateChoisie.getTime() + service.duration * 60000) }
    });
    if (concurrent >= service.maxSimultaneous) return res.status(409).json({ success: false, message: `Créneau complet (max ${service.maxSimultaneous} simultanés)` });

    const booking = await ServiceBooking.create({
      clientId: req.user._id, serviceId, parkingBookingId, parkingId,
      scheduledAt: dateChoisie, priceSnapshot: service.price, durationSnapshot: service.duration, clientNotes
    });
    const populated = await ServiceBooking.findById(booking._id).populate('serviceId', 'name category subtype price').populate('parkingId', 'name address');
    res.status(201).json({ success: true, message: 'Réservation créée avec succès', data: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
};

// GET /api/service-bookings/me - Mes réservations (Client)
exports.getMesReservations = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const filtre = { clientId: req.user._id };
    if (status) filtre.status = status;
    const total    = await ServiceBooking.countDocuments(filtre);
    const bookings = await ServiceBooking.find(filtre)
      .populate('serviceId', 'name category subtype')
      .populate('parkingId', 'name address city')
      .sort({ scheduledAt: -1 }).skip((page - 1) * limit).limit(Number(limit));
    res.json({ success: true, data: bookings, pagination: { total, page: Number(page), pages: Math.ceil(total / limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
};

// GET /api/service-bookings/parking/:parkingId - Vue parking (Employee/Company)
exports.getReservationsDuParking = async (req, res) => {
  try {
    const { parkingId } = req.params;
    const { status, date } = req.query;
    const filtre = { parkingId };
    if (status) filtre.status = status;
    if (date) {
      const debut = new Date(date); debut.setHours(0,0,0,0);
      const fin   = new Date(date); fin.setHours(23,59,59,999);
      filtre.scheduledAt = { $gte: debut, $lte: fin };
    }
    const bookings = await ServiceBooking.find(filtre)
      .populate('clientId', 'name phone vehiclePlate')
      .populate('serviceId', 'name category subtype duration')
      .sort({ scheduledAt: 1 });
    res.json({ success: true, count: bookings.length, data: bookings });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
};

// PUT /api/service-bookings/:id/status - Changer le statut (Employee/Company)
exports.changerStatut = async (req, res) => {
  try {
    const { status, employeeNotes, cancellationReason } = req.body;
    const booking = await ServiceBooking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, message: 'Réservation introuvable' });
    const possibles = TRANSITIONS[booking.status] || [];
    if (!possibles.includes(status)) {
      return res.status(400).json({ success: false, message: `Impossible : "${booking.status}" → "${status}". Autorisés : ${possibles.join(', ') || 'aucun'}` });
    }
    if (status === 'in_progress') booking.startedAt   = new Date();
    if (status === 'completed')   booking.completedAt = new Date();
    booking.status = status;
    if (employeeNotes)      booking.employeeNotes      = employeeNotes;
    if (cancellationReason) booking.cancellationReason = cancellationReason;
    if (status === 'in_progress' && req.user.role === 'employee') booking.assignedEmployeeId = req.user._id;
    await booking.save();
    res.json({ success: true, message: `Statut mis à jour : ${status}`, data: booking });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
};

// DELETE /api/service-bookings/:id - Annuler ma réservation (Client)
exports.annulerMaReservation = async (req, res) => {
  try {
    const booking = await ServiceBooking.findOne({ _id: req.params.id, clientId: req.user._id });
    if (!booking) return res.status(404).json({ success: false, message: 'Réservation introuvable' });
    if (['completed','in_progress','cancelled'].includes(booking.status)) {
      return res.status(400).json({ success: false, message: `Impossible d'annuler le statut "${booking.status}"` });
    }
    booking.status             = 'cancelled';
    booking.cancellationReason = req.body.reason || 'Annulé par le client';
    await booking.save();
    res.json({ success: true, message: 'Réservation annulée avec succès' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
};

// POST /api/service-bookings/:id/review - Laisser un avis (Client)
exports.laisserUnAvis = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    if (!rating || rating < 1 || rating > 5) return res.status(400).json({ success: false, message: 'Note entre 1 et 5 requise' });
    const booking = await ServiceBooking.findOne({ _id: req.params.id, clientId: req.user._id, status: 'completed' });
    if (!booking) return res.status(404).json({ success: false, message: 'Réservation introuvable ou service non terminé' });
    if (booking.reviewSubmitted) return res.status(400).json({ success: false, message: 'Avis déjà soumis' });
    const avis = await ServiceReview.create({ clientId: req.user._id, serviceId: booking.serviceId, bookingId: booking._id, rating, comment });
    booking.reviewSubmitted = true;
    await booking.save();
    res.status(201).json({ success: true, message: 'Avis soumis avec succès', data: avis });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ success: false, message: 'Avis déjà soumis' });
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
};
