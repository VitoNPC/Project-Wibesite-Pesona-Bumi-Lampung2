const express = require('express');
const pool = require('../config/db');

const router = express.Router();

const safeJson = (val, fallback = []) => {
  if (Array.isArray(val) || (val && typeof val === 'object')) return val;
  try {
    return val ? JSON.parse(val) : fallback;
  } catch (_) {
    return fallback;
  }
};

// GET /api/destinations — ambil semua destinasi aktif beserta paket wisatanya
router.get('/', async (req, res, next) => {
  try {
    const [destRows] = await pool.query(
      'SELECT * FROM destinations WHERE is_active = 1 ORDER BY is_featured DESC, id ASC'
    );
    const [pkgRows] = await pool.query(
      'SELECT * FROM tour_packages WHERE is_active = 1 ORDER BY id ASC'
    );

    const pkgByDest = new Map();
    for (const p of pkgRows) {
      if (!pkgByDest.has(p.destination_id)) pkgByDest.set(p.destination_id, []);
      pkgByDest.get(p.destination_id).push({
        id: p.id,
        name: p.name,
        description: p.description,
        duration: p.duration,
        price_per_person: Number(p.price_per_person),
        includes: safeJson(p.includes, [])
      });
    }

    const data = destRows.map((d) => ({
      id: d.id,
      slug: d.slug,
      name: d.name,
      category: d.category,
      location_short: d.location_short,
      location_full: d.location_full,
      short_description: d.short_description,
      full_description: d.full_description,
      attractions: safeJson(d.attractions, []),
      activities: safeJson(d.activities, []),
      facilities: safeJson(d.facilities, []),
      tips: safeJson(d.tips, []),
      image_url: d.image_url,
      gallery_urls: safeJson(d.gallery_urls, []),
      maps_url: d.maps_url,
      maps_embed_url: d.maps_embed_url,
      adult_price: Number(d.adult_price),
      child_price: Number(d.child_price),
      rating: Number(d.rating),
      is_featured: Boolean(d.is_featured),
      packages: pkgByDest.get(d.id) || []
    }));

    return res.json({ success: true, data });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
