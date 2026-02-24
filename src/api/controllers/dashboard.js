const Transaction = require("../models/transaction");
const Budget = require("../models/budget");
const Category = require("../models/category");

/**
 * @route   GET /api/dashboard
 * @desc    Obtener todos los datos necesarios para el dashboard
 * @access  Private
 */
const getDashboardData = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Fechas del mes actual
    const startOfMonth = new Date(currentYear, currentMonth - 1, 1);
    const endOfMonth = new Date(currentYear, currentMonth, 0, 23, 59, 59);

    // Ejecutar todas las queries en paralelo para mayor velocidad
    const [
      totalBalance,
      monthlyStats,
      recentTransactions,
      budgets,
      categoryExpenses,
    ] = await Promise.all([
      // Balance total
      Transaction.calculateBalance(userId),

      // Stats del mes actual
      (async () => {
        const transactions = await Transaction.find({
          userId,
          date: { $gte: startOfMonth, $lte: endOfMonth },
        });

        const income = transactions
          .filter((t) => t.type === "income")
          .reduce((sum, t) => sum + t.amount, 0);

        const expenses = transactions
          .filter((t) => t.type === "expense")
          .reduce((sum, t) => sum + Math.abs(t.amount), 0);

        return { income, expenses, balance: income - expenses };
      })(),

      // Últimas 10 transacciones
      Transaction.find({ userId }).sort({ date: -1 }).limit(10),

      // Presupuestos del mes actual
      Budget.find({
        userId,
        period: "monthly",
        month: currentMonth,
        year: currentYear,
      }),

      // Gastos por categoría del mes actual
      Transaction.sumByCategory(userId, startOfMonth, endOfMonth),
    ]);

    res.status(200).json({
      success: true,
      data: {
        balance: totalBalance,
        monthly: monthlyStats,
        recentTransactions,
        budgets,
        expensesByCategory: categoryExpenses,
      },
    });
  } catch (error) {
    console.error("Error en getDashboardData:", error);
    res.status(500).json({
      success: false,
      error: "Error al obtener datos del dashboard",
    });
  }
};

module.exports = {
  getDashboardData,
};