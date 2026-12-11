const express = require("express");
const router = express.Router();
const { authenticate } = require("../../middleware/auth.middleware");
const { requireRole } = require("../../middleware/role.middleware");
const { validate } = require("../../middleware/validation.middleware");
const controller = require("./viewing.controller");
const {
  createRequestSchema,
  requestParamsSchema,
  updateRequestSchema,
} = require("./viewing.validation");

router.use(authenticate, requireRole("tenant", "landlord"));

router.post(
  "/",
  requireRole("tenant"),
  validate(createRequestSchema),
  controller.createRequest
);

router.get("/", controller.listRequests);

router.get(
  "/:requestId",
  validate(requestParamsSchema, "params"),
  controller.getRequest
);

router.put(
  "/:requestId",
  validate(requestParamsSchema, "params"),
  validate(updateRequestSchema),
  controller.updateRequest
);

module.exports = router;