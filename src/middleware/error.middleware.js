function errorHandler(error, req, res, next) {
  const statusCode =
    Number.isInteger(error.statusCode) && error.statusCode >= 400
      ? error.statusCode
      : 500;
  if (statusCode === 500) {
    console.error(error);
  }
  res.status(statusCode).json({
    statusCode,
    message: statusCode === 500 ? "Internal server error" : error.message,
    error: statusCode === 500 ? "Internal Server Error" : error.name || "Error",
  });
}

module.exports = { errorHandler };
