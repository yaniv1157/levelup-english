"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { createClient } from "@/lib/supabase-browser";
import type { VocabularyBankEntry } from "@/types/database";

type SortOption = "newest" | "most_looked_up" | "alphabetical";
type ExportFormat = "word" | "pdf";

export default function VocabularyPage() {
  const [words, setWords] = useState<VocabularyBankEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("newest");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const supabase = createClient();

  const fetchWords = useCallback(async () => {
    setLoading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("vocabulary_bank")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setWords(data);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchWords();
  }, [fetchWords]);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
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

  const lastLookedUp = useMemo(() => {
    if (words.length === 0) return null;
    const sorted = [...words].sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    return new Date(sorted[0].created_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }, [words]);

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
    setShowExportMenu(false);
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
      // PDF: open styled HTML in new tab for printing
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

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-center justify-center gap-3">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-lg text-muted">Loading your vocabulary...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
            <svg
              className="w-5 h-5 text-primary"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
              />
            </svg>
          </div>
          <h1 className="text-3xl font-bold text-foreground">My Vocabulary</h1>
        </div>

        {words.length > 0 && (
          <div className="relative">
            <button
              onClick={() => setShowExportMenu((prev) => !prev)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-secondary text-white text-base font-medium rounded-lg hover:bg-secondary-hover transition-colors"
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
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              Export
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
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {showExportMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-border z-20 py-1">
                <button
                  onClick={() => handleExport("word")}
                  className="w-full text-left px-4 py-3 text-base text-foreground hover:bg-gray-50 transition-colors flex items-center gap-3"
                >
                  <span className="text-lg">📝</span>
                  Word (.doc)
                </button>
                <button
                  onClick={() => handleExport("pdf")}
                  className="w-full text-left px-4 py-3 text-base text-foreground hover:bg-gray-50 transition-colors flex items-center gap-3"
                >
                  <span className="text-lg">📄</span>
                  PDF
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Stats Bar */}
      {words.length > 0 && (
        <div className="flex flex-wrap items-center gap-6 mb-8 p-4 bg-gray-50 rounded-xl border border-border">
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold text-foreground">
              {words.length}
            </span>
            <span className="text-base text-muted">words saved</span>
          </div>
          {lastLookedUp && (
            <div className="flex items-center gap-2">
              <span className="text-base text-muted">Last looked up:</span>
              <span className="text-base font-semibold text-foreground">
                {lastLookedUp}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Search & Sort */}
      {words.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted"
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
              className="w-full pl-10 pr-4 py-3 text-base bg-white border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            className="px-4 py-3 text-base bg-white border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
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
          <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <svg
              className="w-8 h-8 text-muted"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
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

      {/* Desktop Table */}
      {filteredAndSorted.length > 0 && (
        <div className="hidden lg:block overflow-x-auto rounded-xl border border-border">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-border">
                <th className="text-left px-4 py-3 text-base font-semibold text-foreground w-10">
                  #
                </th>
                <th className="text-left px-4 py-3 text-base font-semibold text-foreground">
                  Word
                </th>
                <th className="text-left px-4 py-3 text-base font-semibold text-foreground">
                  Part of Speech
                </th>
                <th className="text-left px-4 py-3 text-base font-semibold text-foreground">
                  Definition
                </th>
                <th className="text-left px-4 py-3 text-base font-semibold text-foreground">
                  Example
                </th>
                <th className="text-center px-4 py-3 text-base font-semibold text-foreground">
                  Looked Up
                </th>
                <th className="text-left px-4 py-3 text-base font-semibold text-foreground">
                  Date Added
                </th>
                <th className="px-4 py-3 w-12" />
              </tr>
            </thead>
            <tbody>
              {filteredAndSorted.map((entry, index) => (
                <tr
                  key={entry.id}
                  className="border-b border-border last:border-b-0 hover:bg-gray-50 transition-colors"
                >
                  <td className="px-4 py-4 text-base text-muted">{index + 1}</td>
                  <td className="px-4 py-4">
                    <span className="text-base font-bold text-foreground">
                      {entry.word}
                    </span>
                    {entry.phonetic && (
                      <span className="ml-2 text-base text-muted">
                        {entry.phonetic}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <span className="text-base italic text-muted">
                      {entry.part_of_speech || "—"}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-base text-foreground max-w-xs">
                    {entry.definition}
                  </td>
                  <td className="px-4 py-4 text-base text-muted max-w-xs">
                    {entry.example || "—"}
                  </td>
                  <td className="px-4 py-4 text-center">
                    <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 bg-primary/10 text-primary text-base font-semibold rounded-full">
                      {entry.looked_up_count}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-base text-muted whitespace-nowrap">
                    {formatDate(entry.created_at)}
                  </td>
                  <td className="px-4 py-4">
                    <button
                      onClick={() => handleDelete(entry.id)}
                      disabled={deletingId === entry.id}
                      className="p-2 rounded-lg text-muted hover:text-error hover:bg-red-50 transition-colors disabled:opacity-50"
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Mobile Cards */}
      {filteredAndSorted.length > 0 && (
        <div className="lg:hidden flex flex-col gap-4">
          {filteredAndSorted.map((entry, index) => (
            <div
              key={entry.id}
              className="bg-white p-5 rounded-xl border border-border"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base text-muted">{index + 1}.</span>
                    <span className="text-lg font-bold text-foreground">
                      {entry.word}
                    </span>
                    {entry.phonetic && (
                      <span className="text-base text-muted">
                        {entry.phonetic}
                      </span>
                    )}
                  </div>
                  {entry.part_of_speech && (
                    <span className="text-base italic text-muted">
                      {entry.part_of_speech}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center justify-center min-w-[28px] px-2 py-0.5 bg-primary/10 text-primary text-base font-semibold rounded-full">
                    {entry.looked_up_count}
                  </span>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    disabled={deletingId === entry.id}
                    className="p-2 rounded-lg text-muted hover:text-error hover:bg-red-50 transition-colors disabled:opacity-50"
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

              <p className="text-base text-foreground mb-2">{entry.definition}</p>

              {entry.example && (
                <p className="text-base text-muted italic mb-3">
                  &ldquo;{entry.example}&rdquo;
                </p>
              )}

              <p className="text-base text-muted">
                {formatDate(entry.created_at)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
