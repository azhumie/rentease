const express = require("express");
const router = express.Router();
const { authenticate } = require("../../middleware/auth.middleware");
const { requireRole } = require("../../middleware/role.middleware");
const { validate } = require("../../middleware/validation.middleware");
const controller = require("./landlord.controller");
const { updateProfileSchema } = require("../users/user.validation");
const { landlordPropertyListSchema } = require("./landlord.validation");

router.use(authenticate, requireRole("landlord"));
router.get(
  "/properties",
  validate(landlordPropertyListSchema, "query"),
  controller.listProperties
);
router.get("/profile", controller.getProfile);
router.put("/profile", validate(updateProfileSchema), controller.updateProfile);

module.exports = router;
