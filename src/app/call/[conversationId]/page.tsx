"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import { JitsiCall } from "@/components/JitsiCall";
import { RatingModal } from "@/components/RatingModal";
import { WordDefinitionCard } from "@/components/WordDefinitionCard";
import { TranslatorPanel } from "@/components/TranslatorPanel";
import { useWordLookup } from "@/hooks/useWordLookup";
import type {
  Conversation,
  Article,
  ArticleTopic,
  CefrLevel,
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

export default function CallPage() {
  const params = useParams();
  const router = useRouter();
  const conversationId = params.conversationId as string;

  const [phase, setPhase] = useState<CallPhase>("loading");
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentProfile, setCurrentProfile] = useState<Profile | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<ArticleTopic | null>(null);
  const [article, setArticle] = useState<Article | null>(null);
  const [loadingArticle, setLoadingArticle] = useState(false);
  const [jitsiRoom, setJitsiRoom] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [showRating, setShowRating] = useState(false);
  const [partnerId, setPartnerId] = useState<string | null>(null);
  const [lookupInput, setLookupInput] = useState("");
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

      setCurrentUserId(user.id);

      // Fetch user profile
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (profileData) {
        setCurrentProfile(profileData);
      }

      // Fetch conversation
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

      // Determine partner
      const partner =
        conv.caller_id === user.id ? conv.callee_id : conv.caller_id;
      setPartnerId(partner);

      // Check conversation status
      if (conv.status === "completed" || conv.status === "cancelled") {
        setErrorMessage("This conversation has already ended");
        setPhase("error");
        return;
      }

      // If conversation is active and has a jitsi room, go directly to call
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

      // If pending, update to active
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

  // Fetch article by topic
  const fetchArticle = useCallback(
    async (topic: ArticleTopic) => {
      setLoadingArticle(true);
      const supabase = createClient();
      const cefrLevel = currentProfile?.cefr_level ?? "B1";

      // Fetch random article matching level + topic
      const { data: articles, error } = await supabase
        .from("articles")
        .select("*")
        .eq("cefr_level", cefrLevel)
        .eq("topic", topic);

      if (error || !articles || articles.length === 0) {
        // Fallback: try any article with matching topic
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

      // Update conversation with article
      await supabase
        .from("conversations")
        .update({ article_id: selectedArticle.id } as never)
        .eq("id", conversationId);

      setLoadingArticle(false);
    },
    [conversationId, currentProfile]
  );

  // Handle topic selection and start call
  const handleTopicSelect = async (topic: ArticleTopic) => {
    setSelectedTopic(topic);
    await fetchArticle(topic);

    const supabase = createClient();
    const cefrLevel = currentProfile?.cefr_level ?? "B1";
    const room =
      conversation?.jitsi_room ?? generateRoomName(cefrLevel);

    // Save room name to conversation
    await supabase
      .from("conversations")
      .update({ jitsi_room: room } as never)
      .eq("id", conversationId);

    setJitsiRoom(room);
    setPhase("call");
  };

  // Handle new article fetch
  const handleNewArticle = async () => {
    if (selectedTopic) {
      await fetchArticle(selectedTopic);
    }
  };

  // Handle call end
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
          <div className="text-5xl mb-4">&#128533;</div>
          <h2 className="text-xl font-bold text-foreground mb-2">Oops!</h2>
          <p className="text-base text-muted mb-6">{errorMessage}</p>
          <button
            type="button"
            onClick={() => router.push("/members")}
            className="px-6 py-3 bg-primary text-white text-base font-medium rounded-lg hover:bg-primary-hover transition-colors"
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

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {TOPICS.map((topic) => (
              <button
                key={topic.value}
                type="button"
                onClick={() => handleTopicSelect(topic.value)}
                disabled={loadingArticle}
                className={`flex flex-col items-center gap-3 p-6 rounded-xl border-2 transition-all ${
                  selectedTopic === topic.value
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:border-primary/50 hover:shadow-md"
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                <span className="text-3xl">{topic.icon}</span>
                <span className="text-base font-medium text-foreground">
                  {topic.label}
                </span>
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

  // Call phase
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 py-4">
        {/* Desktop: side by side. Mobile: stacked */}
        <div className="flex flex-col lg:flex-row gap-4 h-[calc(100vh-8rem)]">
          {/* Video panel — 60% on desktop */}
          <div className="lg:w-[60%] h-[50vh] lg:h-full">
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

          {/* Content panel — 40% on desktop */}
          <div className="lg:w-[40%] h-[50vh] lg:h-full flex flex-col">
            <div className="bg-card rounded-xl border border-border p-6 flex-1 overflow-y-auto">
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
                    <h2 className="text-xl font-bold text-foreground">
                      {article.title}
                    </h2>
                  </div>

                  {/* Article body */}
                  <div className="prose prose-base max-w-none">
                    <p className="text-base text-foreground leading-relaxed whitespace-pre-line">
                      {article.body}
                    </p>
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
                            className="flex gap-2 p-3 rounded-lg bg-background"
                          >
                            <span className="font-semibold text-primary text-base">
                              {item.word}
                            </span>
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
                    className="w-full py-3 px-4 rounded-lg border border-border text-base font-medium text-muted hover:bg-gray-50 transition-colors disabled:opacity-50"
                  >
                    {loadingArticle ? "Loading..." : "New Article"}
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-center">
                  <div>
                    <div className="text-4xl mb-3">&#128214;</div>
                    <p className="text-base text-muted">
                      No article loaded yet.
                      <br />
                      Start your free conversation!
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Translator panel */}
            <div className="mt-3 shrink-0">
              <TranslatorPanel />
            </div>

            {/* Word Lookup bar */}
            <div className="mt-3 relative">
              <WordDefinitionCard
                result={wordResult}
                loading={wordLoading}
                error={wordError}
                onDismiss={dismissWord}
              />
              <form onSubmit={handleLookupSubmit} className="flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-lg" role="img" aria-label="book">
                    {"\uD83D\uDCD6"}
                  </span>
                  <input
                    ref={lookupInputRef}
                    type="text"
                    value={lookupInput}
                    onChange={(e) => setLookupInput(e.target.value)}
                    placeholder="Look up a word..."
                    className="w-full pl-10 pr-4 py-2.5 border border-border rounded-lg text-base text-foreground placeholder:text-muted bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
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
          </div>
        </div>
      </div>
    </div>
  );
}
