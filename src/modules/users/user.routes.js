const express = require("express");
const { authenticate } = require("../../middleware/auth.middleware");
const { validate } = require("../../middleware/validation.middleware");
const controller = require("./user.controller");
const { updateProfileSchema } = require("./user.validation");

const router = express.Router();

router.use(authenticate);
router.get("/profile", controller.getProfile);
router.put("/profile", validate(updateProfileSchema), controller.updateProfile);

module.exports = router;
