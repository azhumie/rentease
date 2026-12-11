const express = require("express");
const { validate } = require("../../middleware/validation.middleware");
const controller = require("./auth.controller");
const { loginSchema, registerSchema } = require("./auth.validation");

const router = express.Router();

router.post("/register", validate(registerSchema), controller.register);
router.post("/login", validate(loginSchema), controller.login);
router.post("/logout", (req, res) =>
  res.status(200).json({ message: "Log out by discarding the JWT" })
);

module.exports = router;
