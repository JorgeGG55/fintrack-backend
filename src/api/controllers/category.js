const Category = require("../models/category");

const getCategories = async (req, res) => {
  try {
    const { type } = req.query;
    const categories = type ? await Category.getByType(type) : await Category.getAll();
    res.status(200).json({ success: true, count: categories.length, data: categories });
  } catch (error) {
    console.error("Error in getCategories:", error);
    res.status(500).json({ success: false, error: "Error fetching categories" });
  }
};

module.exports = { getCategories };