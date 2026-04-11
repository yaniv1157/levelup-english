"use client";

import { useState, useRef, useCallback } from "react";
import { createClient } from "@/lib/supabase-browser";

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

export interface WordLookupResult {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  definition: string;
  example: string;
}

interface UseWordLookupReturn {
  result: WordLookupResult | null;
  loading: boolean;
  error: string | null;
  lookupWord: (word: string) => Promise<void>;
  dismiss: () => void;
}

const AUTO_HIDE_MS = 10_000;

interface VocabularyBankRow {
  looked_up_count: number;
}

interface VocabularyBankInsert {
  user_id: string;
  word: string;
  phonetic: string;
  part_of_speech: string;
  definition: string;
  example: string;
  context: string | null;
  looked_up_count: number;
}

/** Fire-and-forget save to Supabase vocabulary_bank */
async function saveToVocabularyBank(entry: WordLookupResult & { context?: string }): Promise<void> {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const userId = user.id;
    const wordKey = entry.word;

    // Check if the word already exists for this user
    const { data: existing } = await supabase
      .from("vocabulary_bank")
      .select("looked_up_count")
      .eq("user_id", userId)
      .eq("word", wordKey)
      .single<VocabularyBankRow>();

    if (existing) {
      // Word exists — update definition fields and increment count
      const nextCount = (existing.looked_up_count ?? 0) + 1;
      await (supabase
        .from("vocabulary_bank") as unknown as { update: (values: Partial<VocabularyBankInsert>) => { eq: (col: string, val: string) => { eq: (col: string, val: string) => Promise<unknown> } } })
        .update({
          phonetic: entry.phonetic,
          part_of_speech: entry.partOfSpeech,
          definition: entry.definition,
          example: entry.example,
          context: entry.context ?? null,
          looked_up_count: nextCount,
        })
        .eq("user_id", userId)
        .eq("word", wordKey);
    } else {
      // New word — insert
      await (supabase
        .from("vocabulary_bank") as unknown as { insert: (values: VocabularyBankInsert) => Promise<unknown> })
        .insert({
          user_id: userId,
          word: wordKey,
          phonetic: entry.phonetic,
          part_of_speech: entry.partOfSpeech,
          definition: entry.definition,
          example: entry.example,
          context: entry.context ?? null,
          looked_up_count: 1,
        });
    }
  } catch {
    // Silently fail — user still sees the definition
  }
}

export function useWordLookup(): UseWordLookupReturn {
  const [result, setResult] = useState<WordLookupResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    setResult(null);
    setError(null);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startAutoHide = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setResult(null);
      setError(null);
      timerRef.current = null;
    }, AUTO_HIDE_MS);
  }, []);

  const lookupWord = useCallback(
    async (word: string) => {
      const trimmed = word.trim().toLowerCase();
      if (!trimmed) return;

      dismiss();
      setLoading(true);

      try {
        const response = await fetch(
          `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(trimmed)}`
        );

        if (!response.ok) {
          setError(`No definition found for "${trimmed}"`);
          setLoading(false);
          startAutoHide();
          return;
        }

        const data: DictionaryApiResponse[] = await response.json();
        const entry = data[0];
        if (!entry || !entry.meanings || entry.meanings.length === 0) {
          setError(`No definition found for "${trimmed}"`);
          setLoading(false);
          startAutoHide();
          return;
        }

        // Get the best phonetic string
        const phonetic =
          entry.phonetic ??
          entry.phonetics?.find((p) => p.text)?.text ??
          "";

        // Get first meaning with a definition
        const firstMeaning = entry.meanings[0];
        const firstDef = firstMeaning.definitions[0];

        const lookupResult: WordLookupResult = {
          word: entry.word,
          phonetic,
          partOfSpeech: firstMeaning.partOfSpeech,
          definition: firstDef.definition,
          example: firstDef.example ?? "",
        };

        setResult(lookupResult);

        // Fire-and-forget save to vocabulary bank
        saveToVocabularyBank(lookupResult);

        startAutoHide();
      } catch {
        setError("Failed to look up word. Check your connection.");
        startAutoHide();
      } finally {
        setLoading(false);
      }
    },
    [dismiss, startAutoHide]
  );

  return { result, loading, error, lookupWord, dismiss };
}
