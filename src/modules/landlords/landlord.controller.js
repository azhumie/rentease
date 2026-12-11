const landlordService = require("./landlord.service");
const userService = require("../users/user.service");

async function getProfile(req, res) {
  const profile = await landlordService.getProfile(Number(req.user.user_id || req.user.sub));
  return res.status(200).json({ profile });
}

async function listProperties(req, res) {
  const result = await landlordService.listProperties(req.user, req.validatedQuery);
  return res.status(200).json(result);
}

async function updateProfile(req, res) {
  const user = await userService.updateProfile(req.user, req.body);
  return res.status(200).json({ user });
}

module.exports = { getProfile, listProperties, updateProfile };
