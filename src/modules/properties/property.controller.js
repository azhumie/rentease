const propertyService = require("./property.service");

async function listProperties(req, res) {
  const result = await propertyService.listProperties(req.validatedQuery);
  return res.status(200).json(result);
}

async function getProperty(req, res) {
  const property = await propertyService.getProperty(req.validatedParams.propertyId, true);
  return res.status(200).json({ data: property });
}

async function createProperty(req, res) {
  const property = await propertyService.createProperty(req.user, req.body);
  return res.status(201).json({ data: property });
}

async function updateProperty(req, res) {
  const property = await propertyService.updateProperty(
    req.user,
    req.validatedParams.propertyId,
    req.body
  );
  return res.status(200).json({ data: property });
}

async function deleteProperty(req, res) {
  const result = await propertyService.deleteProperty(
    req.user,
    req.validatedParams.propertyId
  );
  return res.status(200).json(result);
}

async function uploadPropertyImage(req, res) {
  const image = await propertyService.uploadPropertyImage(
    req.user,
    req.validatedParams.propertyId,
    req.file
  );
  return res.status(201).json({ image });
}

module.exports = {
  listProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
  uploadPropertyImage,
};
