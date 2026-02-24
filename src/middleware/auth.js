const { verifyToken } = require("../utils/jwt");
const User = require("../api/models/user");

const protect = async (req, res, next) => {
  try {
    let token;

    // Verificar si el token viene en el header Authorization
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      // Extraer token del header: "Bearer <token>"
      token = req.headers.authorization.split(" ")[1];
    }

    // Si no hay token, rechazar
    if (!token) {
      return res.status(401).json({
        success: false,
        error: "No autorizado - No se proporcionó token",
      });
    }

    // Verificar y decodificar el token
    const decoded = verifyToken(token);

    // Buscar el usuario en la BD
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        error: "No autorizado - Usuario no encontrado",
      });
    }

    // Adjuntar usuario al request para usarlo en los controladores
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: "No autorizado - Token inválido",
    });
  }
};

module.exports = { protect };