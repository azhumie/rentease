const Joi = require("joi");

const propertyParamsSchema = Joi.object({
  propertyId: Joi.number().integer().positive().required(),
});

module.exports = { propertyParamsSchema };