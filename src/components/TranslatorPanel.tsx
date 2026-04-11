"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { createClient } from "@/lib/supabase-browser";
import { PronunciationButton } from "@/components/ui/PronunciationButton";

interface PhoneticEntry {
  text?: string;
  audio?: string;
}

interface DefinitionEntry {
  definition: string;
  example?: string;
}

interface MeaningEntry {
  partOfSpeech: string;
  definitions: DefinitionEntry[];
}

interface DictionaryApiResponse {
  word: string;
  phonetic?: string;
  phonetics?: PhoneticEntry[];
  meanings: MeaningEntry[];
}

interface TranslatorResult {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  definition: string;
  example: string;
}

export function TranslatorPanel() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<TranslatorResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setUserId(user.id);
      }
    };
    fetchUser();
  }, []);

  const saveToVocabularyBank = useCallback(
    async (wordData: TranslatorResult) => {
      if (!userId) return;

      const supabase = createClient();

      const { data: existing } = await supabase
        .from("vocabulary_bank")
        .select("id, looked_up_count")
        .eq("user_id", userId)
        .eq("word", wordData.word)
        .single();

      const row = existing as { id: string; looked_up_count: number } | null;

      if (row) {
        await supabase
          .from("vocabulary_bank")
          .update({
            looked_up_count: row.looked_up_count + 1,
          } as never)
          .eq("user_id", userId)
          .eq("word", wordData.word);
      } else {
        await supabase.from("vocabulary_bank").insert({
          user_id: userId,
          word: wordData.word,
          phonetic: wordData.phonetic,
          part_of_speech: wordData.partOfSpeech,
          definition: wordData.definition,
          example: wordData.example,
          looked_up_count: 1,
        } as never);
      }
    },
    [userId]
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const trimmed = input.trim().toLowerCase();
      if (!trimmed) return;

      setResult(null);
      setError(null);
      setLoading(true);
      setInput("");
      inputRef.current?.focus();

      try {
        const response = await fetch(
          `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(trimmed)}`
        );

        if (!response.ok) {
          setError(`No definition found for "${trimmed}"`);
          setLoading(false);
          return;
        }

        const data: DictionaryApiResponse[] = await response.json();
        const entry = data[0];

        if (!entry || !entry.meanings || entry.meanings.length === 0) {
          setError(`No definition found for "${trimmed}"`);
          setLoading(false);
          return;
        }

        const phonetic =
          entry.phonetic ??
          entry.phonetics?.find((p) => p.text)?.text ??
          "";

        const firstMeaning = entry.meanings[0];
        const firstDef = firstMeaning.definitions[0];

        const wordData: TranslatorResult = {
          word: entry.word,
          phonetic,
          partOfSpeech: firstMeaning.partOfSpeech,
          definition: firstDef.definition,
          example: firstDef.example ?? "",
        };

        setResult(wordData);

        saveToVocabularyBank(wordData);
      } catch {
        setError("Failed to look up word. Check your connection.");
      } finally {
        setLoading(false);
      }
    },
    [input, saveToVocabularyBank]
  );

  return (
    <div className="bg-card rounded-xl border border-border p-4 h-[200px] flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-2 mb-3 shrink-0">
        <svg
          className="w-5 h-5 text-secondary"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.5 21l5.25-11.25L21 21m-9-3h7.5M3 5.621a48.474 48.474 0 016-.371m0 0c1.12 0 2.233.038 3.334.114M9 5.25V3m3.334 2.364C11.176 10.658 7.69 15.08 3 17.502m9.334-12.138c.896.061 1.785.147 2.666.257m-4.589 8.495a18.023 18.023 0 01-3.827-5.802"
          />
        </svg>
        <h3 className="text-sm font-semibold text-foreground">Translator</h3>
      </div>

      {/* Results area */}
      <div className="flex-1 overflow-y-auto min-h-0 mb-3">
        {loading && (
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin shrink-0" />
            <span className="text-sm text-muted">Looking up...</span>
          </div>
        )}

        {error && !loading && (
          <p className="text-sm text-error">{error}</p>
        )}

        {result && !loading && (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-base font-bold text-foreground">
                {result.word}
              </span>
              <PronunciationButton text={result.word} size="sm" />
              {result.phonetic && (
                <span className="text-xs text-muted">{result.phonetic}</span>
              )}
              <span className="inline-flex px-1.5 py-0.5 bg-secondary/10 text-secondary text-xs font-medium rounded-full">
                {result.partOfSpeech}
              </span>
            </div>
            <p className="text-sm text-foreground leading-snug">
              {result.definition}
            </p>
            {result.example && (
              <p className="text-xs text-muted italic leading-snug">
                &ldquo;{result.example}&rdquo;
              </p>
            )}
          </div>
        )}

        {!result && !loading && !error && (
          <p className="text-sm text-muted/60">
            Look up any English word to see its definition, pronunciation, and usage.
          </p>
        )}
      </div>

      {/* Input form */}
      <form onSubmit={handleSubmit} className="flex gap-2 shrink-0">
        <div className="relative flex-1 min-w-0">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type a word..."
            className="w-full pl-9 pr-3 py-1.5 border border-border rounded-lg text-sm text-foreground placeholder:text-muted bg-card focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
          />
        </div>
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="shrink-0 px-3 py-1.5 bg-secondary text-white text-sm font-medium rounded-lg hover:bg-secondary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Look up
        </button>
      </form>
    </div>
  );
}
