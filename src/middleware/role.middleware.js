function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ statusCode: 403, message: "You do not have permission to perform this action", error: "Forbidden" });
    }
    return next();
  };
}

module.exports = { requireRole };
