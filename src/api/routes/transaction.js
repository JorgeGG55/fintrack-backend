const express = require("express");
const {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getStats,
} = require("../controllers/transaction");
const { protect } = require("../../middleware/auth");

const router = express.Router();

router.use(protect);

router.get("/stats/summary", getStats);
router.get("/", getTransactions);
router.get("/:id", getTransaction);
router.post("/", createTransaction);
router.put("/:id", updateTransaction);
router.delete("/:id", deleteTransaction);

module.exports = router;