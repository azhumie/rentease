const Joi = require("joi");

const landlordPropertyListSchema = Joi.object({
  verification_status: Joi.string().valid("pending", "verified", "rejected"),
  availability_status: Joi.string().valid("available", "full", "hidden"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

module.exports = { landlordPropertyListSchema };
