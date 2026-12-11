const express = require("express");
const router = express.Router();
const { authenticate } = require("../../middleware/auth.middleware");
const { requireRole } = require("../../middleware/role.middleware");
const { validate } = require("../../middleware/validation.middleware");
const controller = require("./admin.controller");
const {
  landlordListSchema,
  verifyLandlordSchema,
  verifyLandlordParamsSchema,
  propertyListSchema,
  verifyPropertyParamsSchema,
  userListSchema,
} = require("./admin.validation");

router.use(authenticate, requireRole("admin"));
router.get("/landlords", validate(landlordListSchema, "query"), controller.listLandlords);
router.put(
  "/landlords/:userId/verification",
  validate(verifyLandlordParamsSchema, "params"),
  validate(verifyLandlordSchema),
  controller.verifyLandlord
);
router.get("/properties", validate(propertyListSchema, "query"), controller.listProperties);
router.put(
  "/properties/:propertyId/verification",
  validate(verifyPropertyParamsSchema, "params"),
  validate(verifyLandlordSchema),
  controller.verifyProperty
);
router.get("/users", validate(userListSchema, "query"), controller.listUsers);

module.exports = router;
