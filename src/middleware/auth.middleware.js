const jwt = require("jsonwebtoken");

function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ statusCode: 401, message: "Authentication token is required", error: "Unauthorized" });
  }
  try {
    req.user = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    return next();
  } catch (error) {
    return res.status(401).json({ statusCode: 401, message: "Authentication token is invalid or expired", error: "Unauthorized" });
  }
}

module.exports = { authenticate };
