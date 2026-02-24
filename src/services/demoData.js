const Transaction = require("../api/models/transaction");
const Budget = require("../api/models/budget");
const { generateTransactionsWithAI, generateBudgetsFromTransactions } = require("./aiGenerator");

const generateDemoData = async (userId, userName = "Usuario") => {
  try {
    console.log(`🎨 Generando datos demo para ${userName}...`);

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

    const budgetAmounts = generateBudgetsFromTransactions(aiTransactions);
    const now = new Date();

    const budgets = Object.entries(budgetAmounts).map(([category, amount]) => ({
      userId,
      category,
      amount,
      period: "monthly",
      month: now.getMonth() + 1,
      year: now.getFullYear(),
    }));

    console.log("💾 Insertando datos en la base de datos...");
    await Transaction.insertMany(transactions);
    await Budget.insertMany(budgets);

    const totalIncome = transactions.filter(t => t.type === "income").reduce((sum, t) => sum + t.amount, 0);
    const totalExpenses = transactions.filter(t => t.type === "expense").reduce((sum, t) => sum + Math.abs(t.amount), 0);

    console.log(`✅ Demo data insertado: ${transactions.length} transacciones, ${budgets.length} presupuestos`);
    console.log(`   Balance: €${(totalIncome - totalExpenses).toFixed(2)}`);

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
    console.error("❌ Error generando demo data:", error);
    throw error;
  }
};

module.exports = { generateDemoData };