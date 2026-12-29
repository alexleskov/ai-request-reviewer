import { useState } from "react";
import { ClipboardCheck, Copy, Loader2, FileSearch, AlertCircle, Eye, EyeOff } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { SYSTEM_PROMPT } from "@/lib/prompt";

const MAX_CHARS = 2000;
const STORAGE_KEY = "review_password";

const Index = () => {
  const [password, setPassword] = useState(() => localStorage.getItem(STORAGE_KEY) ?? "");
  const [showPassword, setShowPassword] = useState(false);
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const handleSubmit = async () => {
    const cleanPassword = password.trim();
    if (!cleanPassword || !input.trim() || isLoading) return;

    setError("");
    setResult("");
    setIsLoading(true);

    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cleanPassword}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-6-luna",
          reasoning_effort: "none",
          temperature: 0.2,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: "# Запрос для обработки:\n\n" + input.trim() },
          ],
        }),
      });

      if (response.status === 401) {
        localStorage.removeItem(STORAGE_KEY);
        setError("Неверный пароль. Проверьте пароль и попробуйте ещё раз.");
        return;
      }

      if (response.status === 429) {
        setError("Слишком много запросов или исчерпан лимит. Попробуйте позже.");
        return;
      }

      const data = await response.json();

      if (data?.error?.code === "unsupported_country_region_territory") {
        setError("Ассистент недоступен из вашей текущей сети. Включите VPN и повторите попытку.");
        return;
      }

      if (response.status === 404 || data?.error?.code === "model_not_found") {
        setError("Модель GPT-6 Luna недоступна для вашего аккаунта OpenAI. Убедитесь, что на аккаунте включён платный доступ к API и новым моделям.");
        return;
      }

      if (!response.ok) {
        setError("Ошибка обработки. Попробуйте позже.");
        return;
      }

      localStorage.setItem(STORAGE_KEY, cleanPassword);
      setResult(data.choices?.[0]?.message?.content || "Не удалось получить результат.");
    } catch {
      setError("Не удалось подключиться к ассистенту. Проверьте интернет или включите VPN и повторите попытку.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  const charsLeft = MAX_CHARS - input.length;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border">
        <div className="container max-w-3xl py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary px-[10px]">
              <FileSearch className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                Авто-ревью запросов в продукт от клиентов и пользователей
              </h1>
              <p className="text-sm text-muted-foreground">
                Сырой запрос от клиента/пользователя → Анализ и ревью за 5 секунд → Структурированное описание запроса с выделением сути: ключевой проблемы/потребности и вопросами, требующими уточнения.
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container max-w-3xl py-8 space-y-6 flex-1">
        <section className="space-y-3">
          <label htmlFor="password-input" className="block text-sm font-medium text-foreground">
            Пароль
          </label>
          <div className="relative">
            <input
              id="password-input"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Введите пароль"
              autoComplete="off"
              disabled={isLoading}
              className="w-full rounded-lg border border-input bg-card p-4 pr-12 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background transition-shadow"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div className="space-y-1 text-xs text-muted-foreground">
            <p>Пароль хранится только в вашем браузере.</p>
            <p>
              Сам пароль записан на{" "}
              <a
                href="https://wiki.yandex.ru/homepage/processy/akkaun/prostranstvo-dlja-vedenija-zadach-klientov/#primer-zagolovka-k-zadache"
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-foreground"
              >
                странице в Яндекс Wiki
              </a>{" "}
              (для открытия нужен доступ к пространству).
            </p>
          </div>
        </section>

        <section className="space-y-3">
          <label htmlFor="request-input" className="block text-sm font-medium text-foreground">
            Текст запроса
          </label>
          <textarea
            id="request-input"
            value={input}
            onChange={(e) => {
              if (e.target.value.length <= MAX_CHARS) {
                setInput(e.target.value);
              }
            }}
            placeholder="Вставьте запрос от клиента здесь..."
            className="w-full min-h-[180px] rounded-lg border border-input bg-card p-4 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background resize-y font-sans leading-relaxed transition-shadow"
            disabled={isLoading}
          />
          <div className="flex items-center justify-between">
            <span className={`text-xs ${charsLeft < 100 ? "text-destructive" : "text-muted-foreground"}`}>
              {charsLeft} / {MAX_CHARS} символов
            </span>
            <button
              onClick={handleSubmit}
              disabled={!password.trim() || !input.trim() || isLoading}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-all hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Обработка...
                </>
              ) : (
                "Сделать ревью запроса"
              )}
            </button>
          </div>
        </section>

        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {isLoading && (
          <div className="rounded-lg border border-border bg-card p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Анализируем запрос...
            </div>
            <div className="space-y-3">
              <div className="h-4 bg-muted rounded animate-pulse-subtle w-3/4" />
              <div className="h-4 bg-muted rounded animate-pulse-subtle w-full" />
              <div className="h-4 bg-muted rounded animate-pulse-subtle w-5/6" />
              <div className="h-4 bg-muted rounded animate-pulse-subtle w-2/3" />
            </div>
          </div>
        )}

        {result && !isLoading && (
          <section className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-medium text-foreground">Результат анализа</span>
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground"
              >
                {copied ? (
                  <>
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    Скопировано
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Скопировать
                  </>
                )}
              </button>
            </div>
            <div className="p-6 result-prose text-sm text-foreground/90 leading-relaxed">
              <ReactMarkdown>{result}</ReactMarkdown>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-border">
        <div className="container max-w-3xl py-4">
          <p className="text-xs text-muted-foreground text-center">
            Анализ выполняется с помощью ИИ · Запросы не сохраняются
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
