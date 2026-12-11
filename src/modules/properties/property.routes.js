const express = require("express");
const router = express.Router();
const { authenticate } = require("../../middleware/auth.middleware");
const { requireRole } = require("../../middleware/role.middleware");
const { validate } = require("../../middleware/validation.middleware");
const { uploadSingleImage } = require("../../middleware/upload.middleware");
const controller = require("./property.controller");
const {
  createPropertySchema,
  updatePropertySchema,
  propertyListSchema,
  propertyParamsSchema,
} = require("./property.validation");

router.get("/", validate(propertyListSchema, "query"), controller.listProperties);
router.post(
  "/:propertyId/images",
  authenticate,
  requireRole("landlord"),
  validate(propertyParamsSchema, "params"),
  uploadSingleImage,
  controller.uploadPropertyImage
);
router.get("/:propertyId", validate(propertyParamsSchema, "params"), controller.getProperty);

router.post(
  "/",
  authenticate,
  requireRole("landlord"),
  validate(createPropertySchema),
  controller.createProperty
);
router.put(
  "/:propertyId",
  authenticate,
  requireRole("landlord", "admin"),
  validate(propertyParamsSchema, "params"),
  validate(updatePropertySchema),
  controller.updateProperty
);
router.delete(
  "/:propertyId",
  authenticate,
  requireRole("landlord", "admin"),
  validate(propertyParamsSchema, "params"),
  controller.deleteProperty
);

module.exports = router;
