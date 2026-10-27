const router = require('express').Router();
const AgencyDetail = require('../models/AgencyDetail');

// GET /api/agency-details
router.get('/', async (req, res) => {
  try {
    let row = await AgencyDetail.findOne();
    if (!row) {
      row = await AgencyDetail.create({
        business_name: '', contact_email: '', instagram: '',
        facebook: '', address: '', timezone: 'America/Denver',
      });
    }
    res.json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/agency-details
router.put('/', async (req, res) => {
  try {
    let row = await AgencyDetail.findOne();
    if (!row) row = await AgencyDetail.create({ business_name: '', contact_email: '' });
    const { business_name, contact_email, instagram, facebook, address, timezone } = req.body;
    await row.update({ business_name, contact_email, instagram, facebook, address, timezone });
    res.json(row);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
