const Transaction = require("../api/models/transaction");
const Budget = require("../api/models/budget");
const { generateTransactionsWithAI, generateBudgetsFromTransactions } = require("./aiGenerator");

const generateDemoData = async (userId, userName = "User") => {
  try {
    console.log(`🎨 Generating demo data for ${userName}...`);

    const aiTransactions = await generateTransactionsWithAI(userName, 3);

    const transactions = aiTransactions.map(t => ({
      userId,
      description: t.description,
      amount: parseFloat(t.amount),
      category: t.category,
      type: t.type,
      paymentMethod: t.paymentMethod || "card",
      date: new Date(t.date),
      isRecurring: t.isRecurring || false,
      recurringDay: t.recurringDay || null,
      notes: "",
      tags: [],
    }));

    // Obtener meses únicos de las transacciones generadas (ej: ["2025-12", "2026-01", "2026-02"])
    const uniqueMonths = [...new Set(aiTransactions.map(t => t.date.slice(0, 7)))].sort();
    console.log(`📅 Generating budgets for: ${uniqueMonths.join(', ')}`);

    // Generar presupuestos independientes para cada mes
    const budgets = [];
    for (const monthKey of uniqueMonths) {
      const [year, month] = monthKey.split('-').map(Number);

      // Calcular gastos reales de ese mes específico
      const monthTransactions = aiTransactions.filter(t => t.date.startsWith(monthKey));
      const expensesByCategory = {};
      monthTransactions
        .filter(t => t.type === "expense")
        .forEach(t => {
          expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + Math.abs(t.amount);
        });

      // Presupuesto = gasto real + 20% de margen, redondeado a decenas
      Object.entries(expensesByCategory).forEach(([category, total]) => {
        budgets.push({
          userId,
          category,
          amount: Math.ceil((total * 1.2) / 10) * 10,
          period: "monthly",
          month,
          year,
        });
      });
    }

    console.log(`💾 Inserting into database...`);
    await Transaction.insertMany(transactions);
    await Budget.insertMany(budgets);

    const totalIncome = transactions.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = transactions.filter(t => t.type === "expense").reduce((sum, t) => sum + Math.abs(t.amount), 0);

    console.log(`✅ Demo data inserted: ${transactions.length} transactions, ${budgets.length} budgets across ${uniqueMonths.length} months`);

    return {
      transactions,
      budgets,
      stats: {
        totalTransactions: transactions.length,
        totalBudgets: budgets.length,
        totalIncome,
        totalExpenses,
        balance: totalIncome - totalExpenses,
      },
    };
  } catch (error) {
    console.error("❌ Error generating demo data:", error);
    throw error;
  }
};

module.exports = { generateDemoData };