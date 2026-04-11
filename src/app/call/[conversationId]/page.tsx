"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import { JitsiCall } from "@/components/JitsiCall";
import { RatingModal } from "@/components/RatingModal";
import { WordDefinitionCard } from "@/components/WordDefinitionCard";
import { TranslatorPanel } from "@/components/TranslatorPanel";
import { useWordLookup } from "@/hooks/useWordLookup";
import { PronunciationButton } from "@/components/ui/PronunciationButton";
import { useTextToSpeech } from "@/hooks/useTextToSpeech";
import type {
  Conversation,
  Article,
  ArticleTopic,
  Profile,
} from "@/types/database";

const TOPICS: { value: ArticleTopic; label: string; icon: string }[] = [
  { value: "small_talk", label: "Small Talk", icon: "💬" },
  { value: "daily_life", label: "Daily Life", icon: "🏠" },
  { value: "work_life", label: "Work & Career", icon: "💼" },
  { value: "technology", label: "Technology", icon: "💻" },
  { value: "health", label: "Health", icon: "🏥" },
  { value: "travel", label: "Travel", icon: "✈️" },
  { value: "business", label: "Business", icon: "📊" },
  { value: "culture", label: "Culture", icon: "🎭" },
  { value: "sports", label: "Sports", icon: "⚽" },
  { value: "science", label: "Science", icon: "🔬" },
  { value: "food", label: "Food", icon: "🍕" },
];

function generateRoomName(cefrLevel: string): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let randomPart = "";
  for (let i = 0; i < 6; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `LevelUp-${cefrLevel}-${randomPart}`;
}

type CallPhase = "loading" | "waiting" | "topic" | "call" | "rating" | "error";

/** Button to read the full article body aloud */
function ReadArticleButton({ text }: { text: string }) {
  const { speak, stop, isPlaying, isSupported } = useTextToSpeech(0.85, 1);

  if (!isSupported) return null;

  const handleClick = () => {
    if (isPlaying) {
      stop();
    } else {
      speak(text);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
        isPlaying
          ? "bg-primary text-white animate-pulse"
          : "bg-primary/10 text-primary hover:bg-primary/20"
      }`}
    >
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        strokeWidth={2}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M15.536 8.464a5 5 0 010 7.072M17.95 6.05a8 8 0 010 11.9M6.5 8.5H4a1 1 0 00-1 1v5a1 1 0 001 1h2.5l4.5 4V4.5l-4.5 4z"
        />
      </svg>
      {isPlaying ? "Stop Reading" : "Read Article"}
    </button>
  );
}

export default function CallPage() {
  const params = useParams();
  const router = useRouter();
  const conversationId = params.conversationId as string;

  const [phase, setPhase] = useState<CallPhase>("loading");
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<ArticleTopic | null>(null);
  const [article, setArticle] = useState<Article | null>(null);
  const [loadingArticle, setLoadingArticle] = useState(false);
  const [jitsiRoom, setJitsiRoom] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [showRating, setShowRating] = useState(false);
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [lookupInput, setLookupInput] = useState("");
  const [mobileTab, setMobileTab] = useState<"video" | "content">("video");
  const lookupInputRef = useRef<HTMLInputElement | null>(null);

  const {
    result: wordResult,
    loading: wordLoading,
    error: wordError,
    lookupWord,
    dismiss: dismissWord,
  } = useWordLookup();

  const handleLookupSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = lookupInput.trim();
    if (!trimmed) return;
    lookupWord(trimmed);
    setLookupInput("");
    lookupInputRef.current?.focus();
  };

  // Load conversation data
  useEffect(() => {
    const loadConversation = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (profileData) {
        setCurrentProfile(profileData);
      }

      const { data: convData, error } = await supabase
        .from("conversations")
        .select("*")
        .eq("id", conversationId)
        .single();

      if (error || !convData) {
        setErrorMessage("Conversation not found");
        setPhase("error");
        return;
      }

      const conv = convData as unknown as Conversation;
      setConversation(conv);

      const partner =
        conv.caller_id === user.id ? conv.callee_id : conv.caller_id;
      setPartnerId(partner);

      if (conv.status === "completed" || conv.status === "cancelled") {
        setErrorMessage("This conversation has already ended");
        setPhase("error");
        return;
      }

      if (conv.status === "active" && conv.jitsi_room) {
        setJitsiRoom(conv.jitsi_room);
        if (conv.article_id) {
          const { data: articleData } = await supabase
            .from("articles")
            .select("*")
            .eq("id", conv.article_id)
            .single();
          if (articleData) setArticle(articleData as unknown as Article);
        }
        setPhase("call");
        return;
      }

      if (conv.status === "pending") {
        await supabase
          .from("conversations")
          .update({
            status: "active",
            started_at: new Date().toISOString(),
          } as never)
          .eq("id", conversationId);
      }

      setPhase("topic");
    };

    loadConversation();
  }, [conversationId, router]);

  const fetchArticle = useCallback(
    async (topic: ArticleTopic) => {
      setLoadingArticle(true);
      const supabase = createClient();
      const cefrLevel = currentProfile?.cefr_level ?? "B1";

      const { data: articles, error } = await supabase
        .from("articles")
        .select("*")
        .eq("cefr_level", cefrLevel)
        .eq("topic", topic);

      if (error || !articles || articles.length === 0) {
        const { data: fallbackArticles } = await supabase
          .from("articles")
          .select("*")
          .eq("topic", topic)
          .limit(10);

        if (fallbackArticles && fallbackArticles.length > 0) {
          const randomIndex = Math.floor(
            Math.random() * fallbackArticles.length
          );
          setArticle(fallbackArticles[randomIndex] as unknown as Article);
        }
        setLoadingArticle(false);
        return;
      }

      const randomIndex = Math.floor(Math.random() * articles.length);
      const selectedArticle = articles[randomIndex] as unknown as Article;
      setArticle(selectedArticle);

      await supabase
        .from("conversations")
        .update({ article_id: selectedArticle.id } as never)
        .eq("id", conversationId);

      setLoadingArticle(false);
    },
    [conversationId, currentProfile]
  );

  const handleTopicSelect = async (topic: ArticleTopic) => {
    setSelectedTopic(topic);
    await fetchArticle(topic);

    const supabase = createClient();
    const cefrLevel = currentProfile?.cefr_level ?? "B1";
    const room =
      conversation?.jitsi_room ?? generateRoomName(cefrLevel);

    await supabase
      .from("conversations")
      .update({ jitsi_room: room } as never)
      .eq("id", conversationId);

    setJitsiRoom(room);
    setPhase("call");
  };

  const handleNewArticle = async () => {
    if (selectedTopic) {
      await fetchArticle(selectedTopic);
    }
  };

  const handleCallEnd = useCallback(() => {
    setShowRating(true);
    setPhase("rating");
  }, []);

  // Loading state
  if (phase === "loading") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-base text-muted">Loading conversation...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (phase === "error") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center p-8 max-w-md">
          <div className="w-16 h-16 rounded-full bg-background-subtle flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">Oops!</h2>
          <p className="text-base text-muted mb-6">{errorMessage}</p>
          <button
            type="button"
            onClick={() => router.push("/members")}
            className="px-6 py-3 bg-primary text-white text-base font-medium rounded-xl hover:bg-primary-hover transition-colors"
          >
            Back to Members
          </button>
        </div>
      </div>
    );
  }

  // Topic selection phase
  if (phase === "topic") {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-2xl mx-auto px-4 py-12">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-bold text-foreground mb-3">
              Choose a Topic
            </h1>
            <p className="text-base text-muted">
              Pick a topic for your conversation. An article will be loaded to
              help guide your discussion.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            {TOPICS.map((topic) => (
              <button
                key={topic.value}
                type="button"
                onClick={() => handleTopicSelect(topic.value)}
                disabled={loadingArticle}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full border text-base font-medium transition-all ${
                  selectedTopic === topic.value
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border bg-card text-foreground hover:border-primary/50 hover:shadow-sm"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <span>{topic.icon}</span>
                <span>{topic.label}</span>
              </button>
            ))}
          </div>

          {loadingArticle && (
            <div className="text-center mt-8">
              <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-base text-muted">
                Finding an article for you...
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Rating modal
  if (phase === "rating" && showRating && partnerId) {
    return (
      <div className="min-h-screen bg-background">
        <RatingModal
          conversationId={conversationId}
          revieweeId={partnerId}
          onClose={() => router.push("/members")}
        />
      </div>
    );
  }

  // Call phase — content panel
  const contentPanel = (
    <div className="bg-card rounded-xl border border-border p-6 flex-1 overflow-y-auto shadow-sm">
      {article ? (
        <div className="space-y-6">
          {/* Article header */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="inline-block px-3 py-1 rounded-full bg-secondary/10 text-secondary text-sm font-medium capitalize">
                {article.topic}
              </span>
              <span className="text-sm text-muted">
                {article.word_count} words
              </span>
            </div>
            <div className="flex items-start gap-2">
              <h2 className="text-xl font-bold text-foreground leading-snug">
                {article.title}
              </h2>
              <PronunciationButton
                text={article.title}
                size="md"
                label="Listen to title"
              />
            </div>
          </div>

          {/* Article body */}
          <div>
            <p className="text-base text-foreground leading-relaxed whitespace-pre-line">
              {article.body}
            </p>
            <div className="mt-3">
              <ReadArticleButton text={article.body} />
            </div>
          </div>

          {/* Vocabulary */}
          {article.vocabulary && article.vocabulary.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-3">
                Vocabulary
              </h3>
              <div className="space-y-2">
                {article.vocabulary.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 p-3 rounded-xl bg-background-subtle border border-border"
                  >
                    <span className="font-semibold text-primary text-base">
                      {item.word}
                    </span>
                    <PronunciationButton text={item.word} size="sm" />
                    <span className="text-base text-muted">
                      &mdash; {item.definition}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Discussion questions */}
          {article.discussion_questions &&
            article.discussion_questions.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-3">
                  Discussion Questions
                </h3>
                <ol className="space-y-2">
                  {article.discussion_questions.map(
                    (question, index) => (
                      <li
                        key={index}
                        className="text-base text-foreground pl-1"
                      >
                        <span className="font-medium text-secondary mr-2">
                          {index + 1}.
                        </span>
                        {question}
                      </li>
                    )
                  )}
                </ol>
              </div>
            )}

          {/* New Article button */}
          <button
            type="button"
            onClick={handleNewArticle}
            disabled={loadingArticle}
            className="w-full py-3 px-4 rounded-xl border border-border text-base font-medium text-muted hover:bg-background-subtle transition-colors disabled:opacity-50"
          >
            {loadingArticle ? "Loading..." : "New Article"}
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-center h-full text-center">
          <div>
            <div className="w-16 h-16 rounded-full bg-background-subtle flex items-center justify-center mx-auto mb-3">
              <svg className="w-8 h-8 text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <p className="text-base text-muted">
              No article loaded yet.
              <br />
              Start your free conversation!
            </p>
          </div>
        </div>
      )}
    </div>
  );

  // Translator + word lookup panel
  const translatorPanel = (
    <>
      <div className="mt-3 shrink-0">
        <TranslatorPanel />
      </div>

      <div className="mt-3 relative">
        <WordDefinitionCard
          result={wordResult}
          loading={wordLoading}
          error={wordError}
          onDismiss={dismissWord}
        />
        <form onSubmit={handleLookupSubmit} className="flex gap-2">
          <div className="relative flex-1">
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
              ref={lookupInputRef}
              type="text"
              value={lookupInput}
              onChange={(e) => setLookupInput(e.target.value)}
              placeholder="Look up a word..."
              className="w-full pl-9 pr-4 py-2.5 border border-border rounded-lg text-base text-foreground placeholder:text-muted bg-card focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={!lookupInput.trim() || wordLoading}
            className="shrink-0 px-4 py-2.5 bg-primary text-white text-base font-medium rounded-lg hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Define
          </button>
        </form>
      </div>
    </>
  );

  // Call phase — main layout
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-4">
        {/* Mobile tab switcher */}
        <div className="lg:hidden flex mb-3 bg-background-subtle rounded-xl p-1">
          <button
            type="button"
            onClick={() => setMobileTab("video")}
            className={`flex-1 py-2.5 text-base font-medium rounded-lg transition-colors ${
              mobileTab === "video"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted"
            }`}
          >
            Video
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("content")}
            className={`flex-1 py-2.5 text-base font-medium rounded-lg transition-colors ${
              mobileTab === "content"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted"
            }`}
          >
            Content
          </button>
        </div>

        {/* Desktop: side by side */}
        <div className="hidden lg:flex gap-4 h-[calc(100vh-8rem)]">
          {/* Video panel — 60% */}
          <div className="w-[60%] h-full">
            {jitsiRoom && currentProfile?.display_name ? (
              <JitsiCall
                roomName={jitsiRoom}
                userName={currentProfile.display_name}
                onCallEnd={handleCallEnd}
              />
            ) : (
              <div className="flex items-center justify-center h-full bg-gray-900 rounded-xl">
                <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            )}
          </div>

          {/* Content panel — 40% */}
          <div className="w-[40%] h-full flex flex-col">
            {contentPanel}
            {translatorPanel}
          </div>
        </div>

        {/* Mobile: tabbed */}
        <div className="lg:hidden">
          {mobileTab === "video" ? (
            <div className="h-[60vh]">
              {jitsiRoom && currentProfile?.display_name ? (
                <JitsiCall
                  roomName={jitsiRoom}
                  userName={currentProfile.display_name}
                  onCallEnd={handleCallEnd}
                />
              ) : (
                <div className="flex items-center justify-center h-full bg-gray-900 rounded-xl">
                  <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col min-h-[60vh]">
              {contentPanel}
              {translatorPanel}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
