const Joi = require("joi");

const landlordListSchema = Joi.object({
  verification_status: Joi.string().valid("pending", "verified", "rejected"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const verifyLandlordParamsSchema = Joi.object({
  userId: Joi.number().integer().positive().required(),
});

const propertyListSchema = Joi.object({
  verification_status: Joi.string().valid("pending", "verified", "rejected"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const verifyPropertyParamsSchema = Joi.object({
  propertyId: Joi.number().integer().positive().required(),
});

const userListSchema = Joi.object({
  role: Joi.string().valid("tenant", "landlord", "admin"),
  account_status: Joi.string().valid("active", "suspended", "deactivated"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const verifyLandlordSchema = Joi.object({
  verification_status: Joi.string().valid("verified", "rejected").required(),
});

module.exports = {
  landlordListSchema,
  verifyLandlordParamsSchema,
  propertyListSchema,
  verifyPropertyParamsSchema,
  userListSchema,
  verifyLandlordSchema,
};
