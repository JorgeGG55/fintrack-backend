const mongoose = require("mongoose");

const budgetSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "El userId es obligatorio"],
      index: true,
    },
    category: {
      type: String,
      required: [true, "La categoría es obligatoria"],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, "El monto del presupuesto es obligatorio"],
      min: [0, "El monto no puede ser negativo"],
      max: [1000000, "El monto no puede exceder 1,000,000"],
    },
    period: {
      type: String,
      enum: {
        values: ["monthly", "yearly"],
        message: "El periodo debe ser: monthly o yearly",
      },
      default: "monthly",
    },
    // Mes y año para presupuestos específicos (opcional)
    month: {
      type: Number,
      min: [1, "El mes debe estar entre 1 y 12"],
      max: [12, "El mes debe estar entre 1 y 12"],
      default: null,
    },
    year: {
      type: Number,
      min: [2020, "El año debe ser mayor a 2020"],
      max: [2100, "El año debe ser menor a 2100"],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);


budgetSchema.index({ userId: 1, category: 1, period: 1 });

// Un usuario no puede tener dos presupuestos iguales para el mismo periodo
budgetSchema.index(
  { userId: 1, category: 1, period: 1, month: 1, year: 1 },
  { unique: true }
);


budgetSchema.pre("save", function (next) {
  // Si es mensual, debe tener mes y año
  if (this.period === "monthly" && (!this.month || !this.year)) {
    // Si no se especifican, usar mes y año actual
    const now = new Date();
    this.month = this.month || now.getMonth() + 1;
    this.year = this.year || now.getFullYear();
  }

  // Si es anual, solo necesita año
  if (this.period === "yearly" && !this.year) {
    this.year = new Date().getFullYear();
  }

  next();
});


// Obtener presupuestos de un usuario para un mes específico
budgetSchema.statics.findByUserAndMonth = function (userId, month, year) {
  return this.find({
    userId,
    period: "monthly",
    month,
    year,
  });
};

// Obtener presupuesto de una categoría específica
budgetSchema.statics.findByCategory = function (userId, category, period = "monthly") {
  const query = { userId, category, period };
  
  if (period === "monthly") {
    const now = new Date();
    query.month = now.getMonth() + 1;
    query.year = now.getFullYear();
  }

  return this.findOne(query);
};


budgetSchema.methods.toJSON = function () {
  const budget = this.toObject();
  budget.id = budget._id;
  delete budget._id;
  delete budget.__v;
  return budget;
};

module.exports =
  mongoose.models.Budget || mongoose.model("Budget", budgetSchema);
