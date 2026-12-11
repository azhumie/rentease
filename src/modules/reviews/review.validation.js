const Joi = require("joi");

const reviewListSchema = Joi.object({
  property_id: Joi.number().integer().positive(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const createReviewSchema = Joi.object({
  property_id: Joi.number().integer().positive().required(),
  rating: Joi.number().integer().min(1).max(5).required(),
  comment: Joi.string().trim().max(1000).allow("", null),
});

const reviewParamsSchema = Joi.object({
  reviewId: Joi.number().integer().positive().required(),
});

const updateReviewSchema = Joi.object({
  rating: Joi.number().integer().min(1).max(5),
  comment: Joi.string().trim().max(1000).allow("", null),
}).min(1);

module.exports = {
  reviewListSchema,
  createReviewSchema,
  reviewParamsSchema,
  updateReviewSchema,
};
