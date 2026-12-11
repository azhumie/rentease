const adminService = require("./admin.service");

async function listLandlords(req, res) {
  const result = await adminService.listLandlords(req.validatedQuery);
  return res.status(200).json(result);
}

async function verifyLandlord(req, res) {
  const profile = await adminService.verifyLandlord(
    req.validatedParams.userId,
    req.body.verification_status
  );
  return res.status(200).json({ profile });
}

async function listProperties(req, res) {
  const result = await adminService.listProperties(req.validatedQuery);
  return res.status(200).json(result);
}

async function verifyProperty(req, res) {
  const property = await adminService.verifyProperty(
    req.validatedParams.propertyId,
    req.body.verification_status
  );
  return res.status(200).json({ property });
}

async function listUsers(req, res) {
  const result = await adminService.listUsers(req.validatedQuery);
  return res.status(200).json(result);
}

module.exports = {
  listLandlords,
  verifyLandlord,
  listProperties,
  verifyProperty,
  listUsers,
};
