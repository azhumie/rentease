const Joi = require("joi");

const createRequestSchema = Joi.object({
  property_id: Joi.number().integer().positive().required(),
  preferred_date: Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .custom((value, helpers) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== value ||
        value < new Date().toISOString().slice(0, 10)
      ) {
        return helpers.error("any.invalid");
      }
      return value;
    })
    .required(),
  preferred_time: Joi.string()
    .pattern(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
    .required(),
});

const requestParamsSchema = Joi.object({
  requestId: Joi.number().integer().positive().required(),
});

const updateRequestSchema = Joi.object({
  status: Joi.string().valid("approved", "declined", "cancelled").required(),
  landlord_response: Joi.string().trim().max(1000).allow(""),
});

module.exports = {
  createRequestSchema,
  requestParamsSchema,
  updateRequestSchema,
};