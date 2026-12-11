const amenityService = require("./amenity.service");

async function listAmenities(req, res) {
  const data = await amenityService.listAmenities();
  return res.status(200).json({ data });
}

module.exports = { listAmenities };
