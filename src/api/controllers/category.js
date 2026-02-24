const Category = require("../models/category");

/**
 * @route   GET /api/categories
 * @desc    Obtener todas las categorías (globales)
 * @access  Private
 */
const getCategories = async (req, res) => {
  try {
    const { type } = req.query;

    let categories;
    
    if (type) {
      categories = await Category.getByType(type);
    } else {
      categories = await Category.getAll();
    }

    res.status(200).json({
      success: true,
      count: categories.length,
      data: categories,
    });
  } catch (error) {
    console.error("Error en getCategories:", error);
    res.status(500).json({
      success: false,
      error: "Error al obtener categorías",
    });
  }
};

module.exports = {
  getCategories,
};