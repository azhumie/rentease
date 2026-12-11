const multer = require("multer");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, callback) {
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.mimetype)) {
      const error = new Error("Only JPG, PNG, or WEBP images are allowed");
      error.statusCode = 400;
      return callback(error);
    }

    return callback(null, true);
  },
});

function uploadSingleImage(req, res, next) {
  upload.single("image")(req, res, (error) => {
    if (error) {
      error.statusCode = error.statusCode || 400;
      return next(error);
    }
    return next();
  });
}

module.exports = { uploadSingleImage };