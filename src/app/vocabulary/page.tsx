"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { createClient } from "@/lib/supabase-browser";
import type { VocabularyBankEntry } from "@/types/database";
import { PronunciationButton } from "@/components/ui/PronunciationButton";

type SortOption = "newest" | "most_looked_up" | "alphabetical";
type ExportFormat = "word" | "pdf";

export default function VocabularyPage() {
  const [words, setWords] = useState<VocabularyBankEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const didFetchRef = useRef(false);

  useEffect(() => {
    if (didFetchRef.current) return;
    didFetchRef.current = true;

    let cancelled = false;

    const fetchWords = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || cancelled) {
        if (!cancelled) setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("vocabulary_bank")
        .select("*")
        .order("created_at", { ascending: false });

      if (!cancelled && !error && data) {
        setWords(data);
      }
      if (!cancelled) setLoading(false);
    };

    fetchWords();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    const supabase = createClient();
    const { error } = await supabase
      .from("vocabulary_bank")
      .delete()
      .eq("id", id);

    if (!error) {
      setWords((prev) => prev.filter((w) => w.id !== id));
    }
    setDeletingId(null);
  };

  const filteredAndSorted = useMemo(() => {
    const lowerSearch = search.toLowerCase();
    const filtered = words.filter(
      (w) =>
        w.word.toLowerCase().includes(lowerSearch) ||
        w.definition.toLowerCase().includes(lowerSearch) ||
        (w.part_of_speech && w.part_of_speech.toLowerCase().includes(lowerSearch))
    );

    switch (sort) {
      case "newest":
        return [...filtered].sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      case "most_looked_up":
        return [...filtered].sort(
          (a, b) => b.looked_up_count - a.looked_up_count
        );
      case "alphabetical":
        return [...filtered].sort((a, b) =>
          a.word.toLowerCase().localeCompare(b.word.toLowerCase())
        );
      default:
        return filtered;
    }
  }, [words, search, sort]);

  const buildHtmlContent = () => {
    const date = new Date().toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });

    const rows = filteredAndSorted
      .map(
        (w, i) =>
          `<tr style="border-bottom:1px solid #e5e7eb;">` +
          `<td style="padding:10px 8px;color:#6b7280;">${i + 1}</td>` +
          `<td style="padding:10px 8px;font-weight:700;">${w.word}${w.phonetic ? ` <span style="color:#9ca3af;font-weight:400;">${w.phonetic}</span>` : ""}</td>` +
          `<td style="padding:10px 8px;font-style:italic;color:#6b7280;">${w.part_of_speech || "\u2014"}</td>` +
          `<td style="padding:10px 8px;">${w.definition}</td>` +
          `<td style="padding:10px 8px;color:#6b7280;font-style:italic;">${w.example || "\u2014"}</td>` +
          `<td style="padding:10px 8px;text-align:center;">${w.looked_up_count}</td>` +
          `</tr>`
      )
      .join("");

    return (
      `<!DOCTYPE html><html><head><meta charset="utf-8"><title>My Vocabulary</title></head>` +
      `<body style="font-family:Arial,sans-serif;max-width:900px;margin:0 auto;padding:40px 20px;">` +
      `<h1 style="font-size:28px;margin-bottom:4px;">My Vocabulary</h1>` +
      `<p style="color:#6b7280;margin-bottom:24px;">LevelUp English \u00b7 ${date} \u00b7 ${filteredAndSorted.length} words</p>` +
      `<table style="width:100%;border-collapse:collapse;font-size:14px;">` +
      `<thead><tr style="background:#f9fafb;border-bottom:2px solid #e5e7eb;">` +
      `<th style="padding:10px 8px;text-align:left;">#</th>` +
      `<th style="padding:10px 8px;text-align:left;">Word</th>` +
      `<th style="padding:10px 8px;text-align:left;">Part of Speech</th>` +
      `<th style="padding:10px 8px;text-align:left;">Definition</th>` +
      `<th style="padding:10px 8px;text-align:left;">Example</th>` +
      `<th style="padding:10px 8px;text-align:center;">Looked Up</th>` +
      `</tr></thead><tbody>${rows}</tbody></table></body></html>`
    );
  };

  const handleExport = (format: ExportFormat) => {
    const html = buildHtmlContent();

    if (format === "word") {
      const wordHtml =
        `<html xmlns:o="urn:schemas-microsoft-com:office:office" ` +
        `xmlns:w="urn:schemas-microsoft-com:office:word" ` +
        `xmlns="http://www.w3.org/TR/REC-html40">` +
        `<head><meta charset="utf-8"></head><body>${html}</body></html>`;
      const blob = new Blob([wordHtml], { type: "application/msword" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `my-vocabulary-${new Date().toISOString().split("T")[0]}.doc`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } else {
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const printWindow = window.open(url, "_blank");
      if (printWindow) {
        printWindow.onload = () => {
          printWindow.print();
          URL.revokeObjectURL(url);
        };
      }
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="flex items-center justify-center gap-3">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-lg text-muted">Loading your vocabulary...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold text-foreground">My Vocabulary</h1>
          {words.length > 0 && (
            <span className="inline-flex items-center justify-center min-w-[32px] h-7 px-2.5 bg-primary/10 text-primary text-sm font-semibold rounded-full">
              {words.length}
            </span>
          )}
        </div>

        {/* Export buttons */}
        {words.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport("word")}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-border rounded-xl text-base font-medium text-foreground hover:bg-background-subtle transition-colors"
            >
              <svg className="w-4 h-4 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export to Word
            </button>
            <button
              type="button"
              onClick={() => handleExport("pdf")}
              className="inline-flex items-center gap-2 px-4 py-2.5 border border-border rounded-xl text-base font-medium text-foreground hover:bg-background-subtle transition-colors"
            >
              <svg className="w-4 h-4 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export to PDF
            </button>
          </div>
        )}
      </div>

      {/* Search & Sort */}
      {words.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <svg
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-muted"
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
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search words, definitions..."
              className="w-full pl-11 pr-4 py-3 text-base bg-background-subtle border-none rounded-full text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/30 transition-colors"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            title="Sort vocabulary"
            aria-label="Sort vocabulary"
            className="px-4 py-3 text-base bg-card border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors text-foreground"
          >
            <option value="newest">Newest first</option>
            <option value="most_looked_up">Most looked up</option>
            <option value="alphabetical">A - Z</option>
          </select>
        </div>
      )}

      {/* Empty State */}
      {words.length === 0 && (
        <div className="text-center py-20">
          <div className="w-20 h-20 bg-background-subtle rounded-2xl flex items-center justify-center mx-auto mb-6">
            <svg
              className="w-10 h-10 text-muted"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-foreground mb-2">
            No words yet!
          </h2>
          <p className="text-base text-muted max-w-md mx-auto">
            Use the Translator during video calls to build your vocabulary. Every
            word you look up will appear here for studying.
          </p>
        </div>
      )}

      {/* No search results */}
      {words.length > 0 && filteredAndSorted.length === 0 && (
        <div className="text-center py-16">
          <p className="text-lg text-muted">
            No words match &quot;{search}&quot;
          </p>
        </div>
      )}

      {/* Word Cards — single column, full width */}
      {filteredAndSorted.length > 0 && (
        <div className="flex flex-col gap-3">
          {filteredAndSorted.map((entry) => (
            <div
              key={entry.id}
              className="bg-card p-5 rounded-xl border border-border shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  {/* Word + pronunciation + part of speech */}
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span className="text-lg font-semibold text-foreground">
                      {entry.word}
                    </span>
                    <PronunciationButton text={entry.word} size="sm" />
                    {entry.phonetic && (
                      <span className="text-sm text-muted">
                        {entry.phonetic}
                      </span>
                    )}
                    {entry.part_of_speech && (
                      <span className="inline-flex px-2 py-0.5 bg-secondary/10 text-secondary text-xs font-medium rounded-full">
                        {entry.part_of_speech}
                      </span>
                    )}
                  </div>

                  {/* Definition */}
                  <p className="text-base text-foreground mb-1.5">
                    {entry.definition}
                  </p>

                  {/* Example */}
                  {entry.example && (
                    <p className="text-sm text-muted italic mb-2">
                      &ldquo;{entry.example}&rdquo;
                    </p>
                  )}

                  {/* Looked up count */}
                  <p className="text-sm text-muted">
                    Looked up {entry.looked_up_count} {entry.looked_up_count === 1 ? "time" : "times"}
                  </p>
                </div>

                {/* Delete button */}
                <button
                  type="button"
                  onClick={() => handleDelete(entry.id)}
                  disabled={deletingId === entry.id}
                  className="p-2 rounded-lg text-muted hover:text-error hover:bg-red-50 transition-colors disabled:opacity-50 shrink-0"
                  title="Delete word"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
