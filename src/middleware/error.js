// ── errorHandler.js ──────────────────────────────────────────────
const errorHandler = (err, req, res, next) => {
  console.error("Error:", err);

  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ success: false, error: "Validation error", details: errors });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(400).json({ success: false, error: `${field} is already registered` });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ success: false, error: "Invalid ID" });
  }

  res.status(err.statusCode || 500).json({ success: false, error: err.message || "Server error" });
};

module.exports = { errorHandler };