const User = require("../models/user");
const Transaction = require("../models/transaction");
const Budget = require("../models/budget");
const { generateToken } = require("../../utils/jwt");
const { generateDemoData } = require("../../services/demoData");
const { sendWelcomeEmail, sendPasswordResetEmail } = require("../../services/email");
const crypto = require("crypto");

/**
 * @route   POST /api/auth/register
 * @desc    Registrar nuevo usuario
 * @access  Public
 */
const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        error: "Por favor, proporciona todos los campos",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: "La contraseña debe tener al menos 6 caracteres",
      });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: "El email ya está registrado",
      });
    }

    // Crear usuario
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
    });

    console.log(`✅ Usuario registrado: ${user.email}`);

    // Generar token
    const token = generateToken(user._id);

    // Responder INMEDIATAMENTE sin esperar los datos
    res.status(201).json({
      success: true,
      token,
      user: user.toPublicJSON(),
      demoDataStatus: "generating",
    });

    // Generar demo data EN BACKGROUND (sin await)
    generateDemoData(user._id, name)
      .then((demoData) => {
        console.log(`✅ Demo data listo para ${name}: ${demoData.stats.totalTransactions} transacciones`);
        // Enviar email de bienvenida cuando los datos estén listos
        sendWelcomeEmail(user, demoData.stats).catch((error) => {
          console.error("Error enviando email de bienvenida:", error);
        });
      })
      .catch((err) => {
        console.error(`❌ Error generando demo data para ${name}:`, err);
      });

  } catch (error) {
    console.error("Error en register:", error);
    res.status(500).json({
      success: false,
      error: "Error al registrar usuario",
    });
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Iniciar sesión
 * @access  Public
 */
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validar campos
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: "Por favor, proporciona email y contraseña",
      });
    }

    // Buscar usuario (incluir password)
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password"
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        error: "Correo no registrado",
      });
    }

    // Verificar contraseña
    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        error: "Contraseña incorrecta",
      });
    }

    // Generar token
    const token = generateToken(user._id);

    console.log(`✅ Login exitoso: ${user.email}`);

    res.status(200).json({
      success: true,
      token,
      user: user.toPublicJSON(),
    });
  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({
      success: false,
      error: "Error al iniciar sesión",
    });
  }
};

/**
 * @route   GET /api/auth/me
 * @desc    Obtener usuario actual
 * @access  Private
 */
const getMe = async (req, res) => {
  try {
    // req.user viene del middleware protect
    res.status(200).json({
      success: true,
      user: req.user.toPublicJSON(),
    });
  } catch (error) {
    console.error("Error en getMe:", error);
    res.status(500).json({
      success: false,
      error: "Error al obtener usuario",
    });
  }
};

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Solicitar reset de contraseña
 * @access  Public
 */
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        error: "Por favor, proporciona un email",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Por seguridad, no revelar si el email existe o no
      return res.status(200).json({
        success: true,
        message: "Si el email existe, recibirás un enlace de recuperación",
      });
    }

    // Generar token de reset
    const resetToken = user.generatePasswordResetToken();
    await user.save({ validateBeforeSave: false });

    // Enviar email
    try {
      await sendPasswordResetEmail(user, resetToken);

      console.log(`✅ Email de reset enviado a: ${user.email}`);

      res.status(200).json({
        success: true,
        message: "Email de recuperación enviado",
      });
    } catch (error) {
      // Si falla el email, limpiar el token
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });

      console.error("Error enviando email de reset:", error);

      return res.status(500).json({
        success: false,
        error: "Error al enviar el email. Inténtalo de nuevo.",
      });
    }
  } catch (error) {
    console.error("Error en forgotPassword:", error);
    res.status(500).json({
      success: false,
      error: "Error al procesar la solicitud",
    });
  }
};

/**
 * @route   POST /api/auth/reset-password/:token
 * @desc    Resetear contraseña con token
 * @access  Public
 */
const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({
        success: false,
        error: "Por favor, proporciona una contraseña",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: "La contraseña debe tener al menos 6 caracteres",
      });
    }

    // Hashear el token de la URL para comparar
    const resetPasswordToken = crypto
      .createHash("sha256")
      .update(req.params.token)
      .digest("hex");

    // Buscar usuario con token válido y no expirado
    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        error: "Token inválido o expirado",
      });
    }

    // Establecer nueva contraseña
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    console.log(`✅ Contraseña reseteada para: ${user.email}`);

    // Generar nuevo token de sesión
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: "Contraseña actualizada correctamente",
      token,
      user: user.toPublicJSON(),
    });
  } catch (error) {
    console.error("Error en resetPassword:", error);
    res.status(500).json({
      success: false,
      error: "Error al resetear la contraseña",
    });
  }
};

/**
 * @route   DELETE /api/auth/delete-account
 * @desc    Eliminar cuenta del usuario y todos sus datos
 * @access  Private
 */
const deleteAccount = async (req, res) => {
  try {
    const userId = req.user._id;
    const userEmail = req.user.email;
    const { password } = req.body;

    // Validar que se proporcionó la contraseña
    if (!password) {
      return res.status(400).json({
        success: false,
        error: "Por favor, confirma tu contraseña para eliminar la cuenta",
      });
    }

    // Buscar usuario con password
    const user = await User.findById(userId).select("+password");

    // Verificar contraseña
    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        error: "Contraseña incorrecta",
      });
    }

    console.log(`🗑️  Iniciando eliminación de cuenta: ${userEmail}`);

    // Eliminar todas las transacciones del usuario
    const deletedTransactions = await Transaction.deleteMany({ userId });
    console.log(`  ✅ ${deletedTransactions.deletedCount} transacciones eliminadas`);

    // Eliminar todos los presupuestos del usuario
    const deletedBudgets = await Budget.deleteMany({ userId });
    console.log(`  ✅ ${deletedBudgets.deletedCount} presupuestos eliminados`);

    // Eliminar el usuario
    await User.findByIdAndDelete(userId);
    console.log(`  ✅ Usuario eliminado`);

    console.log(`✅ Cuenta eliminada completamente: ${userEmail}`);

    res.status(200).json({
      success: true,
      message: "Cuenta eliminada exitosamente",
      deleted: {
        transactions: deletedTransactions.deletedCount,
        budgets: deletedBudgets.deletedCount,
        user: true,
      },
    });
  } catch (error) {
    console.error("Error en deleteAccount:", error);
    res.status(500).json({
      success: false,
      error: "Error al eliminar la cuenta",
    });
  }
};

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  deleteAccount,
};