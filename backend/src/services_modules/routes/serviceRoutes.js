const express  = require('express');
const router   = express.Router();
const { protect, authorize } = require('../middlewares/auth');
const { getServices, getCategories, getServiceById, createService, updateService, deleteService } = require('../controllers/serviceController');

router.get('/',           getServices);
router.get('/categories', getCategories);
router.get('/:id',        getServiceById);
router.post('/',   protect, authorize('company','super_admin'), createService);
router.put('/:id', protect, authorize('company','super_admin'), updateService);
router.delete('/:id', protect, authorize('company','super_admin'), deleteService);

module.exports = router;
