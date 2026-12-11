function validate(schema, source = "body") {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], { abortEarly: false, stripUnknown: true });
    if (error) {
      return res.status(400).json({
        statusCode: 400,
        message: "Validation failed",
        error: "Bad Request",
        details: error.details.map((detail) => detail.message),
      });
    }
    const target =
      source === "query"
        ? "validatedQuery"
        : source === "params"
          ? "validatedParams"
          : source;
    req[target] = value;
    return next();
  };
}

module.exports = { validate };
