const reviewService = require("./review.service");

async function listReviews(req, res) {
  const result = await reviewService.listReviews(req.validatedQuery);
  return res.status(200).json(result);
}

async function createReview(req, res) {
  const review = await reviewService.createReview(req.user, req.body);
  return res.status(201).json({ review });
}

async function updateReview(req, res) {
  const review = await reviewService.updateReview(
    req.user,
    req.validatedParams.reviewId,
    req.body
  );
  return res.status(200).json({ review });
}

async function deleteReview(req, res) {
  const result = await reviewService.deleteReview(
    req.user,
    req.validatedParams.reviewId
  );
  return res.status(200).json(result);
}

module.exports = { listReviews, createReview, updateReview, deleteReview };
