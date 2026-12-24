import type { Language } from "../../src/i18n/languages";

/** Replies the way Gemini might write them, for the mocked service. */
export const REPLIES: Record<Language, Record<string, unknown>> = {
  ru: {
    summary:
      "В этом месяце доходы были выше расходов. Итоги ещё не окончательные.",
    categories: "Больше всего ушло на питание.",
    changes: "Расходы на питание заметно выросли.",
    savings: "Вы сохранили часть дохода и пополнили накопления.",
    budget: "Бюджет на питание превышен.",
    recommendations: [
      "Составляйте список покупок на неделю.",
      "Пересмотрите лимит на питание.",
      "Откладывайте сумму на цели сразу после зарплаты.",
    ],
  },
  kk: {
    summary: "Бұл айда кіріс шығыстан жоғары болды. Ай әлі аяқталған жоқ.",
    categories: "Қаражаттың көп бөлігі тамаққа жұмсалды.",
    changes: "Тамаққа жұмсалған шығыс айтарлықтай өсті.",
    savings: "Сіз кірістің бір бөлігін сақтап қалдыңыз.",
    budget: "Тамақ бюджеті лимиттен асты.",
    recommendations: [
      "Апталық сатып алу тізімін жасаңыз.",
      "Тамаққа қойылған лимитті қайта қараңыз.",
      "Жалақы түскен күні мақсаттарға ақша бөліңіз.",
    ],
  },
  en: {
    summary: "You earned more than you spent. The month isn't over yet.",
    categories: "Food took the largest share.",
    changes: "Spending on food rose noticeably.",
    savings: "You kept part of your income.",
    budget: "The food budget is over its limit.",
    recommendations: [
      "Plan a weekly shopping list.",
      "Review your food limit.",
      "Move money to your goals on payday.",
    ],
  },
};

/** Wraps a reply the way the Interactions API does. */
export const interaction = (reply: unknown, status = "completed") => ({
  id: "v1_test",
  object: "interaction",
  status,
  steps: [
    { type: "thought", signature: "c2ln" },
    {
      type: "model_output",
      content: [
        {
          type: "text",
          text: typeof reply === "string" ? reply : JSON.stringify(reply),
        },
      ],
    },
  ],
});
