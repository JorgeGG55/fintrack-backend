require("dotenv").config();
const express = require("express");
const { connectDB } = require("./src/config/db");
const cors = require("cors");
const { errorHandler } = require("./src/middleware/error");

// Importar rutas
const authRoutes = require("./src/api/routes/authRoutes");
const transactionRoutes = require("./src/api/routes/transaction");
const categoryRoutes = require("./src/api/routes/category");
const budgetRoutes = require("./src/api/routes/budget");
const dashboardRoutes = require("./src/api/routes/dashboard");

const app = express();

// Middlewares
app.use(express.json());
app.use(cors());

// Conectar DB y seed de categorías
const startServer = async () => {
  await connectDB();
  
  // Rutas
  app.use("/api/auth", authRoutes);
  app.use("/api/transactions", transactionRoutes);
  app.use("/api/categories", categoryRoutes);
  app.use("/api/budgets", budgetRoutes);
  app.use("/api/dashboard", dashboardRoutes);

  // 404
  app.use((req, res, next) => {
    return res.status(404).json({
      success: false,
      error: "Ruta no encontrada",
    });
  });

  // Error handler
  app.use(errorHandler);

  // Iniciar servidor
  app.listen(3000, () => {
    console.log("✅ Servidor funcionando en http://localhost:3000");
  });
};

startServer();