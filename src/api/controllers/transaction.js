const Transaction = require("../models/transaction");

const getTransactions = async (req, res) => {
  try {
    const { startDate, endDate, category, type, limit = 100, page = 1 } = req.query;
    const query = { userId: req.user._id };

    if (startDate && endDate) {
      query.date = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    if (category) query.category = category;
    if (type) query.type = type;

    const skip = (page - 1) * limit;
    const transactions = await Transaction.find(query).sort({ date: -1 }).limit(parseInt(limit)).skip(skip);
    const total = await Transaction.countDocuments(query);

    res.status(200).json({ success: true, count: transactions.length, total, page: parseInt(page), pages: Math.ceil(total / limit), data: transactions });
  } catch (error) {
    console.error("Error in getTransactions:", error);
    res.status(500).json({ success: false, error: "Error fetching transactions" });
  }
};

const getTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!transaction) {
      return res.status(404).json({ success: false, error: "Transaction not found" });
    }
    res.status(200).json({ success: true, data: transaction });
  } catch (error) {
    console.error("Error in getTransaction:", error);
    res.status(500).json({ success: false, error: "Error fetching transaction" });
  }
};

const createTransaction = async (req, res) => {
  try {
    const { description, amount, type, category, paymentMethod, date, notes, tags, isRecurring, recurringDay } = req.body;

    if (!description || !amount || !type || !category || !date) {
      return res.status(400).json({ success: false, error: "Missing required fields" });
    }

    const transaction = await Transaction.create({
      userId: req.user._id, description, amount, type, category, paymentMethod, date, notes, tags, isRecurring, recurringDay,
    });

    console.log(`✅ Transaction created: ${transaction._id}`);
    res.status(201).json({ success: true, data: transaction });
  } catch (error) {
    console.error("Error in createTransaction:", error);
    res.status(500).json({ success: false, error: "Error creating transaction" });
  }
};

const updateTransaction = async (req, res) => {
  try {
    let transaction = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!transaction) {
      return res.status(404).json({ success: false, error: "Transaction not found" });
    }

    transaction = await Transaction.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    console.log(`✅ Transaction updated: ${transaction._id}`);
    res.status(200).json({ success: true, data: transaction });
  } catch (error) {
    console.error("Error in updateTransaction:", error);
    res.status(500).json({ success: false, error: "Error updating transaction" });
  }
};

const deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({ _id: req.params.id, userId: req.user._id });
    if (!transaction) {
      return res.status(404).json({ success: false, error: "Transaction not found" });
    }

    await transaction.deleteOne();
    console.log(`✅ Transaction deleted: ${req.params.id}`);
    res.status(200).json({ success: true, message: "Transaction deleted successfully" });
  } catch (error) {
    console.error("Error in deleteTransaction:", error);
    res.status(500).json({ success: false, error: "Error deleting transaction" });
  }
};

const getStats = async (req, res) => {
  try {
    const { month, year } = req.query;
    let startDate, endDate;

    if (month && year) {
      startDate = new Date(year, month - 1, 1);
      endDate = new Date(year, month, 0, 23, 59, 59);
    } else {
      const now = new Date();
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    }

    const balance = await Transaction.calculateBalance(req.user._id);
    const periodTransactions = await Transaction.find({ userId: req.user._id, date: { $gte: startDate, $lte: endDate } });

    const periodIncome = periodTransactions.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
    const periodExpenses = periodTransactions.filter(t => t.type === "expense").reduce((sum, t) => sum + Math.abs(t.amount), 0);
    const byCategory = await Transaction.sumByCategory(req.user._id, startDate, endDate);

    res.status(200).json({
      success: true,
      data: {
        overall: balance,
        period: { startDate, endDate, income: periodIncome, expenses: periodExpenses, balance: periodIncome - periodExpenses, transactionCount: periodTransactions.length },
        byCategory,
      },
    });
  } catch (error) {
    console.error("Error in getStats:", error);
    res.status(500).json({ success: false, error: "Error fetching stats" });
  }
};

module.exports = { getTransactions, getTransaction, createTransaction, updateTransaction, deleteTransaction, getStats };