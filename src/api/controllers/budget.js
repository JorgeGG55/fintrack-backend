const Budget = require("../models/budget");

const getBudgets = async (req, res) => {
  try {
    const { month, year, period } = req.query;
    const query = { userId: req.user._id };
    if (period) query.period = period;
    if (month && year) { query.month = parseInt(month); query.year = parseInt(year); }

    const budgets = await Budget.find(query).sort({ category: 1 });
    res.status(200).json({ success: true, count: budgets.length, data: budgets });
  } catch (error) {
    console.error("Error in getBudgets:", error);
    res.status(500).json({ success: false, error: "Error fetching budgets" });
  }
};

const createBudget = async (req, res) => {
  try {
    const { category, amount, period, month, year } = req.body;

    if (!category || !amount) {
      return res.status(400).json({ success: false, error: "Category and amount are required" });
    }

    const budget = await Budget.create({ userId: req.user._id, category, amount, period, month, year });
    console.log(`✅ Budget created: ${budget.category} - ${budget.amount}`);
    res.status(201).json({ success: true, data: budget });
  } catch (error) {
    console.error("Error in createBudget:", error);
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: "A budget already exists for this category and period" });
    }
    res.status(500).json({ success: false, error: "Error creating budget" });
  }
};

const updateBudget = async (req, res) => {
  try {
    let budget = await Budget.findOne({ _id: req.params.id, userId: req.user._id });
    if (!budget) {
      return res.status(404).json({ success: false, error: "Budget not found" });
    }

    budget = await Budget.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    console.log(`✅ Budget updated: ${budget.category}`);
    res.status(200).json({ success: true, data: budget });
  } catch (error) {
    console.error("Error in updateBudget:", error);
    res.status(500).json({ success: false, error: "Error updating budget" });
  }
};

const deleteBudget = async (req, res) => {
  try {
    const budget = await Budget.findOne({ _id: req.params.id, userId: req.user._id });
    if (!budget) {
      return res.status(404).json({ success: false, error: "Budget not found" });
    }

    await budget.deleteOne();
    console.log(`✅ Budget deleted: ${budget.category}`);
    res.status(200).json({ success: true, message: "Budget deleted successfully" });
  } catch (error) {
    console.error("Error in deleteBudget:", error);
    res.status(500).json({ success: false, error: "Error deleting budget" });
  }
};

module.exports = { getBudgets, createBudget, updateBudget, deleteBudget };