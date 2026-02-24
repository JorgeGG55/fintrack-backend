const Budget = require("../models/budget");

/**
 * @route   GET /api/budgets
 * @desc    Obtener todos los presupuestos del usuario
 * @access  Private
 */
const getBudgets = async (req, res) => {
  try {
    const { month, year, period } = req.query;

    const query = { userId: req.user._id };

    if (period) {
      query.period = period;
    }

    if (month && year) {
      query.month = parseInt(month);
      query.year = parseInt(year);
    }

    const budgets = await Budget.find(query).sort({ category: 1 });

    res.status(200).json({
      success: true,
      count: budgets.length,
      data: budgets,
    });
  } catch (error) {
    console.error("Error en getBudgets:", error);
    res.status(500).json({
      success: false,
      error: "Error al obtener presupuestos",
    });
  }
};

/**
 * @route   POST /api/budgets
 * @desc    Crear nuevo presupuesto
 * @access  Private
 */
const createBudget = async (req, res) => {
  try {
    const { category, amount, period, month, year } = req.body;

    if (!category || !amount) {
      return res.status(400).json({
        success: false,
        error: "Categoría y monto son obligatorios",
      });
    }

    const budget = await Budget.create({
      userId: req.user._id,
      category,
      amount,
      period,
      month,
      year,
    });

    console.log(`✅ Presupuesto creado: ${budget.category} - ${budget.amount}`);

    res.status(201).json({
      success: true,
      data: budget,
    });
  } catch (error) {
    console.error("Error en createBudget:", error);
    
    // Error de duplicado
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        error: "Ya existe un presupuesto para esta categoría en este periodo",
      });
    }

    res.status(500).json({
      success: false,
      error: "Error al crear presupuesto",
    });
  }
};

/**
 * @route   PUT /api/budgets/:id
 * @desc    Actualizar presupuesto
 * @access  Private
 */
const updateBudget = async (req, res) => {
  try {
    let budget = await Budget.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!budget) {
      return res.status(404).json({
        success: false,
        error: "Presupuesto no encontrado",
      });
    }

    budget = await Budget.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    console.log(`✅ Presupuesto actualizado: ${budget.category}`);

    res.status(200).json({
      success: true,
      data: budget,
    });
  } catch (error) {
    console.error("Error en updateBudget:", error);
    res.status(500).json({
      success: false,
      error: "Error al actualizar presupuesto",
    });
  }
};

/**
 * @route   DELETE /api/budgets/:id
 * @desc    Eliminar presupuesto
 * @access  Private
 */
const deleteBudget = async (req, res) => {
  try {
    const budget = await Budget.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!budget) {
      return res.status(404).json({
        success: false,
        error: "Presupuesto no encontrado",
      });
    }

    await budget.deleteOne();

    console.log(`✅ Presupuesto eliminado: ${budget.category}`);

    res.status(200).json({
      success: true,
      message: "Presupuesto eliminado correctamente",
    });
  } catch (error) {
    console.error("Error en deleteBudget:", error);
    res.status(500).json({
      success: false,
      error: "Error al eliminar presupuesto",
    });
  }
};

module.exports = {
  getBudgets,
  createBudget,
  updateBudget,
  deleteBudget,
};