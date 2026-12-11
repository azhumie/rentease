const express = require("express");
const router = express.Router();
const controller = require("./amenity.controller");

router.get("/", controller.listAmenities);

module.exports = router;
