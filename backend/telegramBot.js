import TelegramBot from "node-telegram-bot-api";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

import { symptom } from "./utils/symptom.js";
import { gemini } from "./utils/gemini.js";
import User from "./models/user.model.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "./.env") });

const token = process.env.TELEGRAM_BOT_TOKEN;

if (!token) {
  console.error("❌ TELEGRAM_BOT_TOKEN is missing.");
  process.exit(1);
}

console.log("🤖 Starting Telegram Bot...");

const bot = new TelegramBot(token, {
  polling: true,
});

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

bot.getMe()
  .then((me) => {
    console.log(`✅ Logged in as @${me.username}`);
  })
  .catch((err) => {
    console.error("❌ Telegram Login Error:", err.message);
  });

bot.on("polling_error", (err) => {
  console.error("❌ Polling Error:", err.message);
});

bot.on("webhook_error", (err) => {
  console.error("❌ Webhook Error:", err.message);
});

// ======================
// /start & /help
// ======================

const welcomeText = `👋 Welcome to JeevantaX!

🤖 I am JeevaMitra

Available Commands
/start
/help
/symptom <your symptoms>
/doctor <problem>
/diet <goal>

Example
/symptom I have fever and headache`;

const helpText = `📖 Commands
/start
/help
/symptom I have cold
/doctor Chest pain
/diet Weight loss`;

bot.onText(/^\/start$/i, async (msg) => {
  await bot.sendMessage(msg.chat.id, welcomeText);
});

bot.onText(/^\/help$/i, async (msg) => {
  await bot.sendMessage(msg.chat.id, helpText);
});

// ======================
// /symptom
// ======================

bot.onText(/^\/symptom\s+(.+)$/is, async (msg, match) => {
  try {
    const text = match[1].trim();
    await bot.sendChatAction(msg.chat.id, "typing");

    const response = await symptom(text);
    await bot.sendMessage(msg.chat.id, response);
  } catch (error) {
    console.error("========== SYMPTOM ERROR ==========");
    console.error(error?.message || error);
    console.error("==================================");
    await bot.sendMessage(msg.chat.id, "❌ Symptom analysis failed.");
  }
});

// ======================
// /doctor
// ======================

bot.onText(/^\/doctor\s+(.+)$/is, async (msg, match) => {
  try {
    const description = match[1].trim();
    await bot.sendChatAction(msg.chat.id, "typing");

    const rawSpecialization = await gemini(description);
    const specialization = (rawSpecialization || "").trim();

    const doctor = await User.findOne({
      role: "doctor",
      specialization: new RegExp(`^${escapeRegex(specialization)}$`, "i"),
    }).sort({ rating: -1 });

    if (!doctor) {
      return bot.sendMessage(
        msg.chat.id,
        `❌ No doctor found for specialization: ${specialization || description}.`
      );
    }

    await bot.sendMessage(
      msg.chat.id,
`👨‍⚕️ Doctor Found

Name : ${doctor.fullName}
Specialization : ${doctor.specialization}
Rating ⭐ ${doctor.rating}`
    );
  } catch (error) {
    console.error("========== DOCTOR ERROR ==========");
    console.error(error?.message || error);
    console.error("==================================");
    await bot.sendMessage(msg.chat.id, "❌ Doctor recommendation failed.");
  }
});

// ======================
// /diet
// ======================

bot.onText(/^\/diet\s+(.+)$/is, async (msg, match) => {
  try {
    const goal = match[1].trim();
    await bot.sendChatAction(msg.chat.id, "typing");

    const response = await symptom(
      `Provide a practical, healthy diet plan for the goal "${goal}" with Daily Meals, Foods to Include, and Foods to Avoid under 250 words.`
    );
    await bot.sendMessage(msg.chat.id, response);
  } catch (error) {
    console.error("========== DIET ERROR ==========");
    console.error(error?.message || error);
    console.error("==================================");
    await bot.sendMessage(msg.chat.id, "❌ Diet generation failed.");
  }
});

// ======================
// Normal Chat
// ======================

bot.on("message", async (msg) => {
  const text = (msg.text || "").trim();

  if (!text || text.startsWith("/")) {
    return;
  }

  try {
    await bot.sendChatAction(msg.chat.id, "typing");

    const response = await symptom(text);
    await bot.sendMessage(msg.chat.id, response);
  } catch (error) {
    console.error("========== CHAT ERROR ==========");
    console.error(error?.message || error);
    console.error("==================================");
    await bot.sendMessage(msg.chat.id, "❌ AI is currently unavailable.");
  }
});

export default bot;