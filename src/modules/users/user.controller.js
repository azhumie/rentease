const userService = require("./user.service");

async function getProfile(req, res) {
  const user = await userService.getProfile(req.user);
  return res.status(200).json({ user });
}

async function updateProfile(req, res) {
  const user = await userService.updateProfile(req.user, req.body);
  return res.status(200).json({ user });
}

module.exports = { getProfile, updateProfile };
