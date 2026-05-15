import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_PROMPT = `# Описание задачи

* Пользователь предоставит сырой запрос от клиента платформы.

* Обработай запрос и выдай структурированный ответ строго по шаблону ниже.

* Используй только информацию из сырого запроса. Не додумывай и не добавляй ничего от себя.

* Если клиент предлагает решение вместо описания проблемы — явно укажи это.

* Проводить критический анализ: реальная проблема или субъективное пожелание.

# Контекст правильной формулировки проблемы

Проблема — это **разрыв между текущим и желаемым состоянием**, который мешает достижению целей и подкрепляется фактами.

**Плохо сформулированная проблема (примеры):**

- «Нужно сделать кнопку ярче»

- «Пользователям неудобно»

- «Сделайте как у конкурентов»

- «Мы считаем, что лучше добавить эту функцию»

**Хорошо сформулированная проблема (примеры):**

- «За последние 30 дней 340 пользователей (18%) бросают заполнение теста на шаге 3, где нужно выбрать несколько вариантов ответа. Среднее время на шаге — 47 секунд (в 3 раза выше нормы). Это приводит к снижению completion rate тестов на 12%.»

- «Менеджеры тратят в среднем 14 минут на ручную проверку одного ответа, хотя раньше было 4 минуты. Из-за этого задерживается выпуск результатов тестов.»

**Критерии хорошей проблемы:**

- Конкретность + Измеримость (цифры, метрики)

- Чёткие последствия (влияние на бизнес/пользователей)

- Отделена от решения

# Формат вывода (обязательно использовать)

Используй следующий шаблон с заголовками. Делай текст максимально понятным, структурированным и лёгким для чтения.

## 1. Ситуация и Проблема

**Ситуация:**  

[Краткое описание контекста из запроса клиента]

**Сформулированная проблема:**  

[Переформулируй проблему клиента чётко. Если проблема не описана — напиши «Не указано»]

**Оценка проблемы:**

- Тип: [Реальная проблема / Субъективное пожелание / Предложенное решение вместо проблемы]

- Подкреплено данными: [Да / Нет / Частично]

- Влияние: [Значимое / Низкое / Не указано]

**Предлагаемое клиентом решение:**  

[Что именно предлагает клиент. Если не предлагает — «Не указано»]  

→ **Комментарий:** Это решение может быть неоптимальным, так как...

## Вопросы для уточнения у клиента

Перечисли вопросы нумерованным списком. Делай их конкретными и полезными.

1. ...

2. ...

# Дополнительные рекомендации

**Язык:** Всё на русском языке.  

**Тон:** Профессиональный, уважительный, конструктивный.  

**Вопросы:** Должны помогать понять реальную проблему, получить метрики, последствия и контекст.  

**Приоритизация:** Если данных о влиянии нет — явно предлагай отнести в backlog как пожелание.

**Пример полного ответа** (для понимания стиля):

## 1. Ситуация и Проблема

**Ситуация:**  

Клиент жалуется на процесс выбора ответов в тесте.

**Сформулированная проблема:**  

Не указано. Клиент сразу предлагает решение.

**Оценка проблемы:**

- Тип: Предложенное решение вместо проблемы

- Подкреплено данными: Нет

- Влияние: Не указано

**Предлагаемое клиентом решение:**  

Сделать возможность множественного выбора ответов без ограничений.  

→ **Комментарий:** Такое решение может нарушить логику фиксации ответов и усложнить проверку результатов.

## Вопросы для уточнения у клиента

1. С какими именно трудностями сталкиваются пользователи при выборе ответов сейчас? Приведите примеры.

2. Есть ли количественные данные (количество жалоб, % бросивших тест, время на шаг и т.д.)?

3. Какое влияние это оказывает на завершение тестов и качество результатов?

4. Когда эта проблема стала заметной?`;

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries = 2
): Promise<Response> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      return response;
    } catch (error) {
      const isLastAttempt = attempt === maxRetries;
      if (isLastAttempt) throw error;
      console.warn(`Fetch attempt ${attempt + 1} failed, retrying in 1s...`, error.message);
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  throw new Error("Unreachable");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userInput } = await req.json();

    if (!userInput || typeof userInput !== "string") {
      return new Response(
        JSON.stringify({ error: "Текст запроса обязателен" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (userInput.length > 2000) {
      return new Response(
        JSON.stringify({ error: "Текст запроса не должен превышать 2000 символов" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
    if (!OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY is not configured");
    }

    const authHeader = "Bearer " + OPENAI_API_KEY;
    const userMessage = "# Запрос для обработки:\n\n" + userInput;

    const response = await fetchWithRetry("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: authHeader,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.2,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userMessage },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("OpenAI API error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "Ошибка обработки. Попробуйте позже." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const result = data.choices?.[0]?.message?.content || "Не удалось получить результат.";

    return new Response(
      JSON.stringify({ result }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("Error:", e);
    return new Response(
      JSON.stringify({ error: "Ошибка обработки. Попробуйте позже." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
