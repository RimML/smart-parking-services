const Service        = require('../models/Service');
const ServiceBooking = require('../models/ServiceBooking');
const Parking        = require('../models/Parking');
const ServiceReview  = require('../models/ServiceReview');

const SUBTYPES_VALIDES = {
  wash: ['simple','complete','premium'],
  oil_change: ['standard','synthetic','full_synthetic'],
  maintenance: ['brakes','filters','tires','full_check'],
  inflation: ['check_only','adjust'],
  inspection: ['quick_check','full_inspection']
};

// GET /api/services - Liste tous les services actifs
exports.getServices = async (req, res) => {
  try {
    const { category, parkingId } = req.query;
    const filtre = { isActive: true };
    if (category)  filtre.category  = category;
    if (parkingId) filtre.parkingId = parkingId;
    const services = await Service.find(filtre).populate('parkingId', 'name address city').sort({ category: 1, price: 1 });
    res.json({ success: true, count: services.length, data: services });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
};

// GET /api/services/categories - Catégories et sous-types
exports.getCategories = (req, res) => {
  res.json({ success: true, data: { categories: Object.keys(SUBTYPES_VALIDES), subtypes: SUBTYPES_VALIDES } });
};

// GET /api/services/:id - Détail d'un service
exports.getServiceById = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id).populate('parkingId', 'name address city');
    if (!service) return res.status(404).json({ success: false, message: 'Service introuvable' });
    const avis = await ServiceReview.find({ serviceId: service._id }).populate('clientId', 'name').sort({ createdAt: -1 }).limit(5);
    let noteMoyenne = 0;
    if (avis.length > 0) noteMoyenne = +(avis.reduce((s, a) => s + a.rating, 0) / avis.length).toFixed(1);
    res.json({ success: true, data: { ...service.toObject(), noteMoyenne, nombreAvis: avis.length, derniersAvis: avis } });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
};

// POST /api/services - Créer un service (Company/Admin)
exports.createService = async (req, res) => {
  try {
    const { name, category, subtype, description, price, duration, parkingId, maxSimultaneous, availableFrom, availableTo } = req.body;
    if (!SUBTYPES_VALIDES[category] || !SUBTYPES_VALIDES[category].includes(subtype)) {
      return res.status(400).json({ success: false, message: `Sous-type "${subtype}" invalide pour "${category}". Valeurs: ${SUBTYPES_VALIDES[category]?.join(', ')}` });
    }
    const parking = await Parking.findById(parkingId);
    if (!parking) return res.status(404).json({ success: false, message: 'Parking introuvable' });
    if (req.user.role === 'company' && parking.companyId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Ce parking ne vous appartient pas' });
    }
    const service = await Service.create({ name, category, subtype, description, price, duration, parkingId, companyId: req.user._id, maxSimultaneous: maxSimultaneous || 1, availableFrom: availableFrom || '08:00', availableTo: availableTo || '20:00' });
    res.status(201).json({ success: true, message: 'Service créé avec succès', data: service });
  } catch (err) {
    if (err.name === 'ValidationError') return res.status(400).json({ success: false, message: err.message });
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
};

// PUT /api/services/:id - Modifier un service
exports.updateService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ success: false, message: 'Service introuvable' });
    if (req.user.role === 'company' && service.companyId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }
    const champs = ['name','description','price','duration','maxSimultaneous','availableFrom','availableTo','isActive'];
    champs.forEach(c => { if (req.body[c] !== undefined) service[c] = req.body[c]; });
    await service.save();
    res.json({ success: true, message: 'Service mis à jour', data: service });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
};

// DELETE /api/services/:id - Désactiver un service (soft delete)
exports.deleteService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);
    if (!service) return res.status(404).json({ success: false, message: 'Service introuvable' });
    if (req.user.role === 'company' && service.companyId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Accès refusé' });
    }
    const actives = await ServiceBooking.countDocuments({ serviceId: service._id, status: { $in: ['pending','confirmed','in_progress'] } });
    if (actives > 0) return res.status(400).json({ success: false, message: `Impossible : ${actives} réservation(s) active(s)` });
    service.isActive = false;
    await service.save();
    res.json({ success: true, message: 'Service désactivé avec succès' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Erreur serveur', error: err.message });
  }
};
