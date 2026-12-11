const express = require("express");
const router = express.Router();
const { authenticate } = require("../../middleware/auth.middleware");
const { requireRole } = require("../../middleware/role.middleware");
const { validate } = require("../../middleware/validation.middleware");
const controller = require("./favorite.controller");
const { propertyParamsSchema } = require("./favorite.validation");

router.use(authenticate, requireRole("tenant"));

router.get("/", controller.listFavorites);

router.post(
  "/:propertyId",
  validate(propertyParamsSchema, "params"),
  controller.addFavorite
);

router.delete(
  "/:propertyId",
  validate(propertyParamsSchema, "params"),
  controller.removeFavorite
);

module.exports = router;