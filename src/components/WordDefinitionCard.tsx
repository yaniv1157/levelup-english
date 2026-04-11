"use client";

import type { WordLookupResult } from "@/hooks/useWordLookup";
import { PronunciationButton } from "@/components/ui/PronunciationButton";

interface WordDefinitionCardProps {
  result: WordLookupResult | null;
  loading: boolean;
  error: string | null;
  onDismiss: () => void;
}

export function WordDefinitionCard({
  result,
  loading,
  error,
  onDismiss,
}: WordDefinitionCardProps) {
  if (!result && !loading && !error) return null;

  return (
    <div className="absolute bottom-full left-0 right-0 mb-2 px-4 sm:px-6 z-10">
      <div className="bg-white border border-border rounded-xl shadow-lg p-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
        {/* Header row with book icon and close button */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-sm font-medium text-muted">
            <span className="text-lg" role="img" aria-label="book">
              {"\uD83D\uDCD6"}
            </span>
            <span>Word Lookup</span>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="p-1 rounded-md hover:bg-gray-100 transition-colors text-muted"
            aria-label="Dismiss definition"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span className="text-base text-muted">Looking up word...</span>
          </div>
        )}

        {/* Error state */}
        {error && !loading && (
          <p className="text-base text-red-500">{error}</p>
        )}

        {/* Result */}
        {result && !loading && (
          <div className="space-y-1.5">
            {/* Word + phonetic + part of speech + pronunciation */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-lg font-bold text-foreground">
                {result.word}
              </span>
              <PronunciationButton text={result.word} size="sm" />
              {result.phonetic && (
                <span className="text-base text-muted">{result.phonetic}</span>
              )}
              <span className="text-sm italic text-secondary">
                {result.partOfSpeech}
              </span>
            </div>

            {/* Definition */}
            <p className="text-base text-foreground leading-relaxed">
              {result.definition}
            </p>

            {/* Example sentence */}
            {result.example && (
              <p className="text-base text-muted italic">
                &ldquo;{result.example}&rdquo;
              </p>
            )}
          </div>
        )}

        {/* Hint */}
        <p className="text-xs text-muted/60 mt-2">
          Type /define or /d followed by a word to look it up
        </p>
      </div>
    </div>
  );
}
