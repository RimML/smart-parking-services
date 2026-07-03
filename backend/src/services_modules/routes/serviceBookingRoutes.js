const express  = require('express');
const router   = express.Router();
const { protect, authorize } = require('../middlewares/auth');
const { createServiceBooking, getMesReservations, getReservationsDuParking, changerStatut, annulerMaReservation, laisserUnAvis } = require('../controllers/serviceBookingController');

router.post('/',    protect, authorize('client'), createServiceBooking);
router.get('/me',   protect, authorize('client'), getMesReservations);
router.delete('/:id', protect, authorize('client'), annulerMaReservation);
router.post('/:id/review', protect, authorize('client'), laisserUnAvis);
router.get('/parking/:parkingId', protect, authorize('employee','company','super_admin'), getReservationsDuParking);
router.put('/:id/status',         protect, authorize('employee','company','super_admin'), changerStatut);

module.exports = router;
