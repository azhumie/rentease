const viewingService = require("./viewing.service");

async function createRequest(req, res) {
  const viewingRequest = await viewingService.createRequest(req.user, req.body);
  return res.status(201).json({ request: viewingRequest });
}

async function listRequests(req, res) {
  const data = await viewingService.listRequests(req.user);
  return res.status(200).json({ data });
}

async function getRequest(req, res) {
  const viewingRequest = await viewingService.getRequest(
    req.user,
    req.validatedParams.requestId
  );
  return res.status(200).json({ request: viewingRequest });
}

async function updateRequest(req, res) {
  const viewingRequest = await viewingService.updateRequest(
    req.user,
    req.validatedParams.requestId,
    req.body
  );
  return res.status(200).json({ request: viewingRequest });
}

module.exports = {
  createRequest,
  listRequests,
  getRequest,
  updateRequest,
};