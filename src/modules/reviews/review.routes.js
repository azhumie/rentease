const express = require("express");
const router = express.Router();
const { authenticate } = require("../../middleware/auth.middleware");
const { requireRole } = require("../../middleware/role.middleware");
const { validate } = require("../../middleware/validation.middleware");
const controller = require("./review.controller");
const {
  reviewListSchema,
  createReviewSchema,
  reviewParamsSchema,
  updateReviewSchema,
} = require("./review.validation");

router.get("/", validate(reviewListSchema, "query"), controller.listReviews);
router.post(
  "/",
  authenticate,
  requireRole("tenant"),
  validate(createReviewSchema),
  controller.createReview
);
router.put(
  "/:reviewId",
  authenticate,
  requireRole("tenant"),
  validate(reviewParamsSchema, "params"),
  validate(updateReviewSchema),
  controller.updateReview
);
router.delete(
  "/:reviewId",
  authenticate,
  requireRole("tenant"),
  validate(reviewParamsSchema, "params"),
  controller.deleteReview
);

module.exports = router;
