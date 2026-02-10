import { useState } from "react";
import { ClipboardCheck, Copy, Loader2, FileSearch, AlertCircle } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/integrations/supabase/client";

const MAX_CHARS = 2000;

const Index = () => {
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const handleSubmit = async () => {
    if (!input.trim() || isLoading) return;
    setError("");
    setResult("");
    setIsLoading(true);

    try {
      const { data, error: fnError } = await supabase.functions.invoke("review-request", {
        body: { userInput: input.trim() },
      });

      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);
      setResult(data.result);
    } catch (e: any) {
      setError(e?.message || "Ошибка обработки. Попробуйте позже.");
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
      // fallback
    }
  };

  const charsLeft = MAX_CHARS - input.length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border">
        <div className="container max-w-3xl py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
              <FileSearch className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                Ревью запросов
              </h1>
              <p className="text-sm text-muted-foreground">
                ИИ-анализ клиентских запросов для продуктовых менеджеров
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="container max-w-3xl py-8 space-y-6">
        {/* Input section */}
        <section className="space-y-3">
          <label
            htmlFor="request-input"
            className="text-sm font-medium text-foreground"
          >
            Сырой запрос от клиента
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
            <span
              className={`text-xs ${
                charsLeft < 100 ? "text-destructive" : "text-muted-foreground"
              }`}
            >
              {charsLeft} / {MAX_CHARS} символов
            </span>
            <button
              onClick={handleSubmit}
              disabled={!input.trim() || isLoading}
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

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Loading skeleton */}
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

        {/* Result */}
        {result && !isLoading && (
          <section className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="text-sm font-medium text-foreground">
                Результат анализа
              </span>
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

      <footer className="border-t border-border mt-auto">
        <div className="container max-w-3xl py-4">
          <p className="text-xs text-muted-foreground text-center">
            Анализ выполняется с помощью ИИ · Данные не сохраняются
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
