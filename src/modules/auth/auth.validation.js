const Joi = require("joi");

const registerSchema = Joi.object({
  first_name: Joi.string().trim().min(1).max(50).required(),
  last_name: Joi.string().trim().min(1).max(50).required(),
  email: Joi.string().trim().email().max(255).lowercase().required(),
  password: Joi.string()
    .min(8)
    .max(128)
    .pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .required()
    .messages({
      "string.pattern.base": "Password must include at least one letter and one number",
    }),
  phone_number: Joi.string().trim().min(5).max(20).required(),
  role: Joi.string().valid("tenant", "landlord").default("tenant"),
  id_type: Joi.when("role", {
    is: "landlord",
    then: Joi.string().trim().min(1).max(50).required(),
    otherwise: Joi.forbidden(),
  }),
  id_number: Joi.when("role", {
    is: "landlord",
    then: Joi.string().trim().min(1).max(100).required(),
    otherwise: Joi.forbidden(),
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().email().max(255).lowercase().required(),
  password: Joi.string().min(1).max(128).required(),
});

module.exports = { loginSchema, registerSchema };
