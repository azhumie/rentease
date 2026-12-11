const Joi = require("joi");

const occupancySchema = Joi.object({
  occupancy_type: Joi.string().valid("solo", "bedspace", "good_for_2").required(),
  monthly_rent: Joi.number().positive().required(),
  available_slots: Joi.number().integer().min(0).required(),
});

const createPropertySchema = Joi.object({
  title: Joi.string().trim().min(3).max(150).required(),
  description: Joi.string().trim().max(5000).allow("", null),
  property_type: Joi.string().valid("room", "apartment", "boarding_house").required(),
  address_line: Joi.string().trim().max(255).allow("", null),
  barangay: Joi.string().trim().min(1).max(100).required(),
  city: Joi.string().trim().min(1).max(100).required(),
  gender_policy: Joi.string().valid("male_only", "female_only", "any").default("any"),
  rules: Joi.string().trim().max(5000).allow("", null),
  availability_status: Joi.string().valid("available", "full", "hidden").default("available"),
  amenity_ids: Joi.array().items(Joi.number().integer().positive()).unique(),
  occupancies: Joi.array().items(occupancySchema).min(1).max(3).required(),
});

const updatePropertySchema = Joi.object({
  title: Joi.string().trim().min(3).max(150),
  description: Joi.string().trim().max(5000).allow("", null),
  property_type: Joi.string().valid("room", "apartment", "boarding_house"),
  address_line: Joi.string().trim().max(255).allow("", null),
  barangay: Joi.string().trim().min(1).max(100),
  city: Joi.string().trim().min(1).max(100),
  gender_policy: Joi.string().valid("male_only", "female_only", "any"),
  rules: Joi.string().trim().max(5000).allow("", null),
  availability_status: Joi.string().valid("available", "full", "hidden"),
}).min(1);

const propertyListSchema = Joi.object({
  city: Joi.string().trim().max(100),
  barangay: Joi.string().trim().max(100),
  property_type: Joi.string().valid("room", "apartment", "boarding_house"),
  gender_policy: Joi.string().valid("male_only", "female_only", "any"),
  availability_status: Joi.string().valid("available", "full", "hidden").default("available"),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const propertyParamsSchema = Joi.object({
  propertyId: Joi.number().integer().positive().required(),
});

module.exports = {
  createPropertySchema,
  updatePropertySchema,
  propertyListSchema,
  propertyParamsSchema,
};
