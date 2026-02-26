const Transaction = require("../models/transaction");
const Budget = require("../models/budget");

const getDashboardData = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
    const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59);

    const [totalBalance, monthlyStats, recentTransactions, budgets, categoryExpenses] = await Promise.all([
      Transaction.calculateBalance(userId),
      (async () => {
        const transactions = await Transaction.find({ userId, date: { $gte: startOfMonth, $lte: endOfMonth } });
        const income = transactions.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
        const expenses = transactions.filter(t => t.type === "expense").reduce((sum, t) => sum + Math.abs(t.amount), 0);
        return { income, expenses, balance: income - expenses };
      })(),
      Transaction.find({ userId }).sort({ date: -1 }).limit(10),
      Budget.find({ userId, period: "monthly", month: currentMonth, year: currentYear }),
      Transaction.sumByCategory(userId, startOfMonth, endOfMonth),
    ]);

    res.status(200).json({
      success: true,
      data: { balance: totalBalance, monthly: monthlyStats, recentTransactions, budgets, expensesByCategory: categoryExpenses },
    });
  } catch (error) {
    console.error("Error in getDashboardData:", error);
    res.status(500).json({ success: false, error: "Error fetching dashboard data" });
  }
};

module.exports = { getDashboardData };