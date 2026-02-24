const OpenAI = require("openai");

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

const AVAILABLE_CATEGORIES = [
  "Food & Dining", "Transportation", "Entertainment", "Shopping",
  "Bills & Utilities", "Healthcare", "Gym & Sports", "Education",
  "Travel", "Salary", "Freelance", "Investments",
];

const transactionSchema = {
  type: "json_schema",
  json_schema: {
    name: "financial_transactions",
    strict: true,
    schema: {
      type: "object",
      properties: {
        transactions: {
          type: "array",
          items: {
            type: "object",
            properties: {
              description: { type: "string" },
              amount: { type: "number" },
              category: { type: "string", enum: AVAILABLE_CATEGORIES },
              type: { type: "string", enum: ["income", "expense"] },
              paymentMethod: { type: "string", enum: ["card", "transfer"] },
              date: { type: "string" },
              isRecurring: { type: "boolean" },
              recurringDay: { type: ["number", "null"] },
            },
            required: ["description", "amount", "category", "type", "paymentMethod", "date", "isRecurring", "recurringDay"],
            additionalProperties: false,
          },
        },
      },
      required: ["transactions"],
      additionalProperties: false,
    },
  },
};

const generateMonthTransactions = async (userName, monthStart, monthEnd) => {
  const monthName = new Date(monthStart + "T12:00:00Z").toLocaleString("es-ES", { month: "long", year: "numeric" });

  console.log(`  📅 Generando mes: ${monthName} (${monthStart} → ${monthEnd})...`);

  const prompt = `Genera transacciones financieras realistas para ${userName} en España.

⚠️ FECHAS CRÍTICO: TODAS las fechas deben estar EXACTAMENTE entre ${monthStart} y ${monthEnd}. 
NO uses fechas anteriores ni posteriores a este rango bajo ningún concepto.

INGRESOS OBLIGATORIOS:
1. Nómina día 28: 2500€ → Salary, income, transfer, isRecurring=true, recurringDay=28
2. 1 ingreso freelance (día aleatorio dentro del rango): 200-500€ → Freelance, income, transfer, isRecurring=false, recurringDay=null
3. 1 ingreso de inversiones o dividendos (día aleatorio dentro del rango): 50-200€ → Investments, income, transfer, isRecurring=false, recurringDay=null

GASTOS RECURRENTES OBLIGATORIOS:
- Netflix día 15: -12.99€ → Entertainment, expense, card, isRecurring=true, recurringDay=15
- Spotify día 1: -10.99€ → Entertainment, expense, card, isRecurring=true, recurringDay=1
- Gimnasio día 1: -45€ → Gym & Sports, expense, card, isRecurring=true, recurringDay=1
- Abono transporte día 1: -54.60€ → Transportation, expense, card, isRecurring=true, recurringDay=1
- Iberdrola día 5: entre -65 y -85€ → Bills & Utilities, expense, card, isRecurring=true, recurringDay=5
- Agua día 10: entre -25 y -35€ → Bills & Utilities, expense, card, isRecurring=true, recurringDay=10
- Movistar día 1: -45€ → Bills & Utilities, expense, card, isRecurring=true, recurringDay=1

GASTOS VARIABLES OBLIGATORIOS (mínimo 1 de cada categoría, días aleatorios dentro del rango):
- Food & Dining: supermercado 3-4 veces → -30 a -80€
- Food & Dining: restaurantes 2-3 veces (nombres españoles creativos) → -15 a -50€
- Food & Dining: cafeterías 3-4 veces (nombres creativos) → -3 a -7€
- Transportation: gasolina 1-2 veces (Repsol, BP, Cepsa) → -50 a -70€
- Shopping: compras 2 veces (Zara, H&M, Amazon, Decathlon) → -20 a -100€
- Healthcare: farmacia o médico 1 vez → -10 a -50€
- Education: curso online o libro 1 vez (Domestika, Udemy) → -10 a -50€
- Travel: transporte o alojamiento 1 vez (RENFE, Booking) → -30 a -150€

REGLAS:
- Gastos: paymentMethod "card", amount negativo
- Ingresos: paymentMethod "transfer", amount positivo
- isRecurring=false y recurringDay=null para todos los gastos variables
- Nombres de comercios variados y creativos
- Balance mensual positivo (ingresos > gastos)`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `Generas datos financieros realistas para España. 
CRÍTICO: Solo puedes usar fechas entre ${monthStart} y ${monthEnd} inclusive. Fechas fuera de este rango son un error grave.
CRÍTICO: Incluye al menos una transacción de cada categoría disponible.`,
      },
      { role: "user", content: prompt },
    ],
    response_format: transactionSchema,
    temperature: 0.8,
  });

  const parsed = JSON.parse(completion.choices[0].message.content);
  const transactions = parsed.transactions || [];

  console.log(`  ✅ ${transactions.length} transacciones para ${monthName}`);
  return transactions;
};

const generateTransactionsWithAI = async (userName, months = 3) => {
  if (!openai) throw new Error("OpenAI API key not configured");

  console.log(`🤖 Generando ${months} meses en paralelo para ${userName}...`);
  const startTime = Date.now();

  const now = new Date();
  const monthPromises = [];

  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth();

    const monthPadded = String(month + 1).padStart(2, "0");
    const lastDayNum = new Date(year, month + 1, 0).getDate();
    const monthStart = `${year}-${monthPadded}-01`;
    const monthEnd = `${year}-${monthPadded}-${String(lastDayNum).padStart(2, "0")}`;

    console.log(`  🗓️  Preparando: ${monthStart} → ${monthEnd}`);
    monthPromises.push(generateMonthTransactions(userName, monthStart, monthEnd));
  }

  const results = await Promise.all(monthPromises);
  const transactions = results.flat().filter(t =>
    t.description && t.amount !== undefined && t.category && t.type && t.date
  );

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`✅ Generadas ${transactions.length} transacciones en ${elapsed}s`);

  return transactions;
};

const generateBudgetsFromTransactions = (transactions, months = 3) => {
  // Agrupar gastos por categoría Y por mes
  const byCategory = {};
  transactions.filter(t => t.type === "expense").forEach(t => {
    const monthKey = new Date(t.date).toISOString().slice(0, 7); // "2026-02"
    if (!byCategory[t.category]) byCategory[t.category] = {};
    if (!byCategory[t.category][monthKey]) byCategory[t.category][monthKey] = 0;
    byCategory[t.category][monthKey] += Math.abs(t.amount);
  });

  const budgets = {};
  for (const [category, monthTotals] of Object.entries(byCategory)) {
    const totals = Object.values(monthTotals);
    // Promedio mensual real + 20% de margen
    const avg = totals.reduce((sum, a) => sum + a, 0) / totals.length;
    budgets[category] = Math.ceil((avg * 1.2) / 10) * 10;
  }
  return budgets;
};

module.exports = { generateTransactionsWithAI, generateBudgetsFromTransactions };