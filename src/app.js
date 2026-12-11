require("dotenv").config();

const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const supabase = require("./config/supabase");

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:3000" }));
app.use(express.json({ limit: "1mb" }));
app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
}));

app.get("/health", (req, res) => {
  res.status(200).json({ status: "ok", service: "rentease-backend" });
});

app.get("/health/database", async (req, res) => {
  if (!supabase) {
    return res.status(503).json({
      status: "error",
      message: "Supabase settings are missing",
    });
  }

  const { error } = await supabase
    .from("amenities")
    .select("amenity_id")
    .limit(1);

  if (error) {
    console.error("Supabase database check failed:", error.message);
    return res.status(503).json({
      status: "error",
      message: "Could not connect to Supabase",
    });
  }

  return res.status(200).json({ status: "ok", database: "connected" });
});

app.use("/api/auth", require("./modules/auth/auth.routes"));
app.use("/api/users", require("./modules/users/user.routes"));
app.use("/api/landlords", require("./modules/landlords/landlord.routes"));
app.use("/api/properties", require("./modules/properties/property.routes"));
app.use("/api/viewing-requests", require("./modules/viewing/viewing.routes"));
app.use("/api/favorites", require("./modules/favorites/favorite.routes"));
app.use("/api/reviews", require("./modules/reviews/review.routes"));
app.use("/api/admin", require("./modules/admin/admin.routes"));
app.use("/api/amenities", require("./modules/properties/amenity.routes"));

app.use((req, res) => {
  res.status(404).json({ statusCode: 404, message: "Route not found", error: "Not Found" });
});

app.use(require("./middleware/error.middleware").errorHandler);

module.exports = app;
