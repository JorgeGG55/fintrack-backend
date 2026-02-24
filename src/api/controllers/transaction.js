const Transaction = require("../models/transaction");

/**
 * @route   GET /api/transactions
 * @desc    Obtener todas las transacciones del usuario
 * @access  Private
 */
const getTransactions = async (req, res) => {
  try {
    const { startDate, endDate, category, type, limit = 100, page = 1 } = req.query;

    // Construir query
    const query = { userId: req.user._id };

    // Filtros opcionales
    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    if (category) {
      query.category = category;
    }

    if (type) {
      query.type = type;
    }

    // Ejecutar query con paginación
    const skip = (page - 1) * limit;
    
    const transactions = await Transaction.find(query)
      .sort({ date: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    // Contar total para paginación
    const total = await Transaction.countDocuments(query);

    res.status(200).json({
      success: true,
      count: transactions.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / limit),
      data: transactions,
    });
  } catch (error) {
    console.error("Error en getTransactions:", error);
    res.status(500).json({
      success: false,
      error: "Error al obtener transacciones",
    });
  }
};

/**
 * @route   GET /api/transactions/:id
 * @desc    Obtener una transacción específica
 * @access  Private
 */
const getTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: "Transacción no encontrada",
      });
    }

    res.status(200).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    console.error("Error en getTransaction:", error);
    res.status(500).json({
      success: false,
      error: "Error al obtener transacción",
    });
  }
};

/**
 * @route   POST /api/transactions
 * @desc    Crear nueva transacción
 * @access  Private
 */
const createTransaction = async (req, res) => {
  try {
    const { description, amount, type, category, paymentMethod, date, notes, tags, isRecurring, recurringDay } = req.body;

    // Validar campos requeridos
    if (!description || !amount || !type || !category || !date) {
      return res.status(400).json({
        success: false,
        error: "Faltan campos obligatorios",
      });
    }

    // Crear transacción
    const transaction = await Transaction.create({
      userId: req.user._id,
      description,
      amount,
      type,
      category,
      paymentMethod,
      date,
      notes,
      tags,
      isRecurring,
      recurringDay,
    });

    console.log(`✅ Transacción creada: ${transaction._id}`);

    res.status(201).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    console.error("Error en createTransaction:", error);
    res.status(500).json({
      success: false,
      error: "Error al crear transacción",
    });
  }
};

/**
 * @route   PUT /api/transactions/:id
 * @desc    Actualizar transacción
 * @access  Private
 */
const updateTransaction = async (req, res) => {
  try {
    // Buscar transacción
    let transaction = await Transaction.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: "Transacción no encontrada",
      });
    }

    // Actualizar
    transaction = await Transaction.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    console.log(`✅ Transacción actualizada: ${transaction._id}`);

    res.status(200).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    console.error("Error en updateTransaction:", error);
    res.status(500).json({
      success: false,
      error: "Error al actualizar transacción",
    });
  }
};

/**
 * @route   DELETE /api/transactions/:id
 * @desc    Eliminar transacción
 * @access  Private
 */
const deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: "Transacción no encontrada",
      });
    }

    await transaction.deleteOne();

    console.log(`✅ Transacción eliminada: ${req.params.id}`);

    res.status(200).json({
      success: true,
      message: "Transacción eliminada correctamente",
    });
  } catch (error) {
    console.error("Error en deleteTransaction:", error);
    res.status(500).json({
      success: false,
      error: "Error al eliminar transacción",
    });
  }
};

/**
 * @route   GET /api/transactions/stats/summary
 * @desc    Obtener resumen de estadísticas
 * @access  Private
 */
const getStats = async (req, res) => {
  try {
    const { month, year } = req.query;
    
    let startDate, endDate;

    if (month && year) {
      // Estadísticas de un mes específico
      startDate = new Date(year, month - 1, 1);
      endDate = new Date(year, month, 0, 23, 59, 59);
    } else {
      // Estadísticas del mes actual
      const now = new Date();
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    }

    // Calcular totales
    const balance = await Transaction.calculateBalance(req.user._id);

    // Totales del periodo
    const periodTransactions = await Transaction.find({
      userId: req.user._id,
      date: { $gte: startDate, $lte: endDate },
    });

    const periodIncome = periodTransactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const periodExpenses = periodTransactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);

    // Gastos por categoría
    const byCategory = await Transaction.sumByCategory(
      req.user._id,
      startDate,
      endDate
    );

    res.status(200).json({
      success: true,
      data: {
        overall: balance,
        period: {
          startDate,
          endDate,
          income: periodIncome,
          expenses: periodExpenses,
          balance: periodIncome - periodExpenses,
          transactionCount: periodTransactions.length,
        },
        byCategory,
      },
    });
  } catch (error) {
    console.error("Error en getStats:", error);
    res.status(500).json({
      success: false,
      error: "Error al obtener estadísticas",
    });
  }
};

module.exports = {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getStats,
};