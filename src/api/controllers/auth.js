const User = require("../models/user");
const Transaction = require("../models/transaction");
const Budget = require("../models/budget");
const { generateToken } = require("../../utils/jwt");
const { generateDemoData } = require("../../services/demoData");
const { sendWelcomeEmail, sendPasswordResetEmail } = require("../../services/email");
const crypto = require("crypto");

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, error: "Please provide all required fields" });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, error: "Password must be at least 6 characters" });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ success: false, error: "Email is already registered" });
    }

    const user = await User.create({ name, email: email.toLowerCase(), password });
    console.log(`✅ User registered: ${user.email}`);

    const token = generateToken(user._id);

    res.status(201).json({ success: true, token, user: user.toPublicJSON(), demoDataStatus: "generating" });

    generateDemoData(user._id, name)
      .then((demoData) => {
        console.log(`✅ Demo data ready for ${name}: ${demoData.stats.totalTransactions} transactions`);
        sendWelcomeEmail(user, demoData.stats).catch((error) => {
          console.error("Error sending welcome email:", error);
        });
      })
      .catch((err) => {
        console.error(`❌ Error generating demo data for ${name}:`, err);
      });

  } catch (error) {
    console.error("Error in register:", error);
    res.status(500).json({ success: false, error: "Error registering user" });
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, error: "Please provide email and password" });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
    if (!user) {
      return res.status(401).json({ success: false, error: "Email not registered" });
    }

    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect) {
      return res.status(401).json({ success: false, error: "Incorrect password" });
    }

    const token = generateToken(user._id);
    console.log(`✅ Successful login: ${user.email}`);

    res.status(200).json({ success: true, token, user: user.toPublicJSON() });
  } catch (error) {
    console.error("Error in login:", error);
    res.status(500).json({ success: false, error: "Error signing in" });
  }
};

const getMe = async (req, res) => {
  try {
    res.status(200).json({ success: true, user: req.user.toPublicJSON() });
  } catch (error) {
    console.error("Error in getMe:", error);
    res.status(500).json({ success: false, error: "Error fetching user" });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, error: "Please provide an email" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(200).json({ success: true, message: "If the email exists, you will receive a reset link" });
    }

    const resetToken = user.generatePasswordResetToken();
    await user.save({ validateBeforeSave: false });

    try {
      await sendPasswordResetEmail(user, resetToken);
      console.log(`✅ Reset email sent to: ${user.email}`);
      res.status(200).json({ success: true, message: "Recovery email sent" });
    } catch (error) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      console.error("Error sending reset email:", error);
      return res.status(500).json({ success: false, error: "Error sending email. Please try again." });
    }
  } catch (error) {
    console.error("Error in forgotPassword:", error);
    res.status(500).json({ success: false, error: "Error processing request" });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ success: false, error: "Please provide a password" });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, error: "Password must be at least 6 characters" });
    }

    const resetPasswordToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, error: "Invalid or expired token" });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    console.log(`✅ Password reset for: ${user.email}`);
    const token = generateToken(user._id);

    res.status(200).json({ success: true, message: "Password updated successfully", token, user: user.toPublicJSON() });
  } catch (error) {
    console.error("Error in resetPassword:", error);
    res.status(500).json({ success: false, error: "Error resetting password" });
  }
};

const deleteAccount = async (req, res) => {
  try {
    const userId = req.user._id;
    const userEmail = req.user.email;
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ success: false, error: "Please confirm your password to delete the account" });
    }

    const user = await User.findById(userId).select("+password");
    const isPasswordCorrect = await user.comparePassword(password);

    if (!isPasswordCorrect) {
      return res.status(401).json({ success: false, error: "Incorrect password" });
    }

    console.log(`🗑️  Deleting account: ${userEmail}`);

    const deletedTransactions = await Transaction.deleteMany({ userId });
    const deletedBudgets = await Budget.deleteMany({ userId });
    await User.findByIdAndDelete(userId);

    console.log(`✅ Account fully deleted: ${userEmail}`);

    res.status(200).json({
      success: true,
      message: "Account deleted successfully",
      deleted: { transactions: deletedTransactions.deletedCount, budgets: deletedBudgets.deletedCount, user: true },
    });
  } catch (error) {
    console.error("Error in deleteAccount:", error);
    res.status(500).json({ success: false, error: "Error deleting account" });
  }
};

module.exports = { register, login, getMe, forgotPassword, resetPassword, deleteAccount };