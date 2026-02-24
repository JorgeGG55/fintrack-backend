const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "El userId es obligatorio"],
      index: true,
    },
    description: {
      type: String,
      required: [true, "La descripción es obligatoria"],
      trim: true,
      minlength: [2, "La descripción debe tener al menos 2 caracteres"],
      maxlength: [200, "La descripción no puede exceder 200 caracteres"],
    },
    amount: {
      type: Number,
      required: [true, "El monto es obligatorio"],
      validate: {
        validator: function (value) {
          return value !== 0;
        },
        message: "El monto no puede ser 0",
      },
    },
    type: {
      type: String,
      enum: {
        values: ["income", "expense"],
        message: "El tipo debe ser: income o expense",
      },
      required: [true, "El tipo es obligatorio"],
    },
    category: {
      type: String,
      required: [true, "La categoría es obligatoria"],
      trim: true,
    },
    paymentMethod: {
      type: String,
      enum: {
        values: ["card", "transfer"],
        message: "El método de pago debe ser: card o transfer",
      },
      required: [true, "El método de pago es obligatorio"],
    },
    date: {
      type: Date,
      required: [true, "La fecha es obligatoria"],
      index: true,
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurringDay: {
      type: Number,
      min: [1, "El día debe estar entre 1 y 31"],
      max: [31, "El día debe estar entre 1 y 31"],
      default: null,
    },
    tags: [
      {
        type: String,
        trim: true,
        maxlength: [20, "Cada tag no puede exceder 20 caracteres"],
      },
    ],
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Las notas no pueden exceder 500 caracteres"],
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

transactionSchema.pre("save", function (next) {
  if (this.type === "expense" && this.amount > 0) {
    this.amount = -Math.abs(this.amount);
  } else if (this.type === "income" && this.amount < 0) {
    this.amount = Math.abs(this.amount);
  }
  next();
});

transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ userId: 1, category: 1 });
transactionSchema.index({ userId: 1, type: 1, date: -1 });
transactionSchema.index({ description: "text", notes: "text" });

transactionSchema.statics.findByDateRange = function (userId, startDate, endDate) {
  return this.find({
    userId,
    date: { $gte: startDate, $lte: endDate },
  }).sort({ date: -1 });
};

transactionSchema.statics.findByMonth = function (userId, month, year) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);
  return this.findByDateRange(userId, startDate, endDate);
};

transactionSchema.statics.sumByCategory = async function (userId, startDate, endDate) {
  return this.aggregate([
    {
      $match: {
        userId: new mongoose.Types.ObjectId(userId),
        date: { $gte: startDate, $lte: endDate },
      },
    },
    {
      $group: {
        _id: "$category",
        total: { $sum: "$amount" },
        count: { $sum: 1 },
      },
    },
    { $sort: { total: 1 } },
  ]);
};

transactionSchema.statics.calculateBalance = async function (userId) {
  const result = await this.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        totalIncome: {
          $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] },
        },
        totalExpenses: {
          $sum: { $cond: [{ $eq: ["$type", "expense"] }, { $abs: "$amount" }, 0] },
        },
      },
    },
  ]);

  if (result.length === 0) return { totalIncome: 0, totalExpenses: 0, balance: 0 };

  const { totalIncome, totalExpenses } = result[0];
  return { totalIncome, totalExpenses, balance: totalIncome - totalExpenses };
};

transactionSchema.statics.search = function (userId, searchText) {
  return this.find({
    userId,
    $text: { $search: searchText },
  }).sort({ score: { $meta: "textScore" } });
};

transactionSchema.methods.toJSON = function () {
  const transaction = this.toObject();
  transaction.id = transaction._id;
  delete transaction._id;
  delete transaction.__v;
  return transaction;
};

transactionSchema.virtual("absoluteAmount").get(function () {
  return Math.abs(this.amount);
});

transactionSchema.set("toJSON", { virtuals: true });
transactionSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Transaction", transactionSchema);