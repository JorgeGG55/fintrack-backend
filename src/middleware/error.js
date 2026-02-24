const errorHandler = (err, req, res, next) => {
  console.error("Error:", err);

  // Error de validación de Mongoose
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      success: false,
      error: "Error de validación",
      details: errors,
    });
  }

  // Error de duplicado (clave única)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(400).json({
      success: false,
      error: `El ${field} ya está registrado`,
    });
  }

  // Error de CastError (ID inválido)
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      error: "ID inválido",
    });
  }

  // Error genérico
  res.status(err.statusCode || 500).json({
    success: false,
    error: err.message || "Error del servidor",
  });
};

module.exports = { errorHandler };