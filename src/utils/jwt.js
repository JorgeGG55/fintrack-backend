const jwt = require("jsonwebtoken");

/**
 * Generar token JWT
 * @param {string} userId - ID del usuario
 * @returns {string} Token JWT
 */
const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || "7d" }
  );
};

/**
 * Verificar token JWT
 * @param {string} token - Token a verificar
 * @returns {object} Payload decodificado
 */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    throw new Error("Token inválido o expirado");
  }
};

module.exports = {
  generateToken,
  verifyToken,
};