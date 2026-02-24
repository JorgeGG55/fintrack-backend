const express = require("express");
const { getCategories } = require("../controllers/category");
const { protect } = require("../../middleware/auth");

const router = express.Router();

router.use(protect);

router.get("/", getCategories);

module.exports = router;