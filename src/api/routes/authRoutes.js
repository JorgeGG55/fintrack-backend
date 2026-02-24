const express = require("express");
const { register, login, getMe, forgotPassword, resetPassword, deleteAccount } = require("../controllers/auth");
const { protect } = require("../../middleware/auth");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);
router.get("/me", protect, getMe);
router.delete("/delete-account", protect, deleteAccount);

module.exports = router;