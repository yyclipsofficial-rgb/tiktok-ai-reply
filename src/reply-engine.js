const replies = {
  greeting: ["أهلاً بيك ❤️", "نورتنا يا غالي 🙌", "يا أهلاً! سعيدين بوجودك ❤️"],
  thanks: ["حبيبي، ده من ذوقك ❤️", "الشكر ليك على دعمك 🙏", "تسلم يا نجم 🌟"],
  question: ["سؤال جميل! وضّحلي تقصد أنهي جزء؟ 👀", "ممكن توضح سؤالك أكتر عشان أساعدك؟ ❤️"],
  general: ["منور الكومنتات ❤️", "رأيك يهمنا، تسلم!", "وجودك أسعدنا يا نجم 🙌"]
};

const blocked = [/\b(spam|شراء متابعين|اكسب فلوس بسرعة)\b/i, /(https?:\/\/|www\.)/i];
const seen = new Set();

export function classifyComment(text = "") {
  const value = String(text).trim();
  if (!value) return "ignore";
  if (blocked.some((pattern) => pattern.test(value))) return "moderate";
  if (/^(اهلا|أهلا|هاي|hello|hi)[!؟.\s❤️😍]*$/i.test(value)) return "greeting";
  if (/^(شكرا|شكرًا|تسلم|thanks|thx)[!؟.\s❤️🙏]*$/i.test(value)) return "thanks";
  if (/[؟?]/.test(value) || /^(ازاي|إزاي|ليه|كيف|متى|فين)/i.test(value)) return "question";
  return "general";
}

export function makeReply(comment, { dedupe = true } = {}) {
  const text = String(comment ?? "").trim();
  const key = text.toLocaleLowerCase("ar");
  if (!text) return { action: "ignore", reason: "empty" };
  if (dedupe && seen.has(key)) return { action: "ignore", reason: "duplicate" };
  const category = classifyComment(text);
  if (category === "moderate") return { action: "moderate", reason: "possible_spam" };
  if (category === "ignore") return { action: "ignore", reason: "empty" };
  const options = replies[category] ?? replies.general;
  const reply = options[Math.floor(Math.random() * options.length)];
  if (dedupe) seen.add(key);
  return { action: "reply", category, reply };
}
