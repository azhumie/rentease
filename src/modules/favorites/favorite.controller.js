const favoriteService = require("./favorite.service");

async function listFavorites(req, res) {
  const data = await favoriteService.listFavorites(req.user);
  return res.status(200).json({ data });
}

async function addFavorite(req, res) {
  const favorite = await favoriteService.addFavorite(
    req.user,
    req.validatedParams.propertyId
  );
  return res.status(201).json({ favorite });
}

async function removeFavorite(req, res) {
  const result = await favoriteService.removeFavorite(
    req.user,
    req.validatedParams.propertyId
  );
  return res.status(200).json(result);
}

module.exports = { listFavorites, addFavorite, removeFavorite };