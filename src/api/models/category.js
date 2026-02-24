const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "El nombre de la categoría es obligatorio"],
      unique: true, // Las categorías son únicas globalmente
      trim: true,
      minlength: [2, "El nombre debe tener al menos 2 caracteres"],
      maxlength: [30, "El nombre no puede exceder 30 caracteres"],
    },
    icon: {
      type: String,
      default: "📦",
      maxlength: [10, "El icono no puede exceder 10 caracteres"],
    },
    color: {
      type: String,
      default: "#6b7280",
      match: [/^#[0-9A-F]{6}$/i, "El color debe ser un código hexadecimal válido"],
    },
    type: {
      type: String,
      enum: {
        values: ["expense", "income", "both"],
        message: "El tipo debe ser: expense, income o both",
      },
      default: "expense",
    },
    order: {
      type: Number,
      default: 0, // Para ordenarlas en el frontend
    },
  },
  {
    timestamps: true,
  }
);

// Obtener todas las categorías
categorySchema.statics.getAll = function () {
  return this.find().sort({ order: 1, name: 1 });
};

// Obtener categorías por tipo
categorySchema.statics.getByType = function (type) {
  return this.find({ type: { $in: [type, "both"] } }).sort({ order: 1 });
};

module.exports = mongoose.model("Category", categorySchema);