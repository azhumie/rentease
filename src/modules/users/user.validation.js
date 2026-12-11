const Joi = require("joi");

const updateProfileSchema = Joi.object({
  first_name: Joi.string().trim().min(1).max(50),
  last_name: Joi.string().trim().min(1).max(50),
  email: Joi.string().trim().email().max(255).lowercase(),
  phone_number: Joi.string().trim().min(5).max(20),
  password: Joi.string()
    .min(8)
    .max(128)
    .pattern(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .messages({
      "string.pattern.base": "Password must include at least one letter and one number",
    }),
}).min(1);

module.exports = { updateProfileSchema };
