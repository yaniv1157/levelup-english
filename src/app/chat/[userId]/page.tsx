"use client";

import { use, useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-browser";
import { useRealtimeChat } from "@/hooks/useRealtimeChat";
import { ChatBubble } from "@/components/ChatBubble";
import type { Profile, CefrLevel } from "@/types/database";

const CEFR_BADGE_COLORS: Record<CefrLevel, string> = {
  A1: "bg-cefr-a1 text-white",
  A2: "bg-cefr-a2 text-white",
  B1: "bg-cefr-b1 text-white",
  B2: "bg-cefr-b2 text-white",
  C1: "bg-cefr-c1 text-white",
  C2: "bg-cefr-c2 text-white",
};

// Loading skeleton for messages
function MessageSkeleton({ isOwn }: { isOwn: boolean }) {
  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-3`}>
      <div
        className={`animate-pulse rounded-2xl ${
          isOwn ? "rounded-br-md bg-primary/20" : "rounded-bl-md bg-gray-200"
        }`}
        style={{
          width: `${Math.floor(Math.random() * 40 + 30)}%`,
          height: "40px",
        }}
      />
    </div>
  );
}

export default function ChatPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId: chatPartnerId } = use(params);

  const { messages, sendMessage, loading } = useRealtimeChat(chatPartnerId);
  const [partner, setPartner] = useState<Profile | null>(null);
  const [currentProfileId, setCurrentProfileId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState("");
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  // Fetch partner profile and current user profile ID
  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient();

      // Get partner profile
      const { data: partnerData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", chatPartnerId)
        .single();

      if (partnerData) {
        setPartner(partnerData as Profile);
      }

      // Get current user's profile ID
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: myProfileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("user_id", user.id)
          .single();
        const myProfile = myProfileData as Profile | null;
        if (myProfile) {
          setCurrentProfileId(myProfile.id);
        }
      }
    };

    fetchData();
  }, [chatPartnerId]);

  // Auto-scroll to bottom when new messages arrive
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Handle sending a message
  const handleSend = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || sending) return;

    setSending(true);
    setInputValue("");

    await sendMessage(trimmed);
    setSending(false);

    // Reset textarea height
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
    }

    // Focus back on input
    inputRef.current?.focus();
  };

  // Handle keyboard input
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Auto-resize textarea
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
    const textarea = e.target;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-background">
      {/* Top bar */}
      <div className="shrink-0 flex items-center gap-3 px-4 sm:px-6 py-3 bg-white border-b border-border">
        {/* Back button */}
        <Link
          href="/chat"
          className="p-2 -ml-2 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <svg
            className="w-5 h-5 text-foreground"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </Link>

        {/* Avatar */}
        <div className="relative shrink-0">
          {partner?.avatar_url ? (
            <img
              src={partner.avatar_url}
              alt={partner.display_name || "User"}
              className="w-10 h-10 rounded-full object-cover"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-white text-base font-medium">
              {partner?.display_name?.[0]?.toUpperCase() || "U"}
            </div>
          )}
          {partner?.is_online && (
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
          )}
        </div>

        {/* Name + status */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-foreground truncate">
              {partner?.display_name || "Loading..."}
            </h2>
            {partner?.cefr_level && (
              <span
                className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  CEFR_BADGE_COLORS[partner.cefr_level]
                }`}
              >
                {partner.cefr_level}
              </span>
            )}
          </div>
          <p className="text-xs text-muted">
            {partner?.is_online ? "Online" : "Offline"}
          </p>
        </div>
      </div>

      {/* Messages area */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto px-4 sm:px-6 py-4"
      >
        {loading ? (
          <div className="space-y-3">
            <MessageSkeleton isOwn={false} />
            <MessageSkeleton isOwn={true} />
            <MessageSkeleton isOwn={false} />
            <MessageSkeleton isOwn={false} />
            <MessageSkeleton isOwn={true} />
            <MessageSkeleton isOwn={true} />
            <MessageSkeleton isOwn={false} />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center mb-3">
              <svg
                className="w-7 h-7 text-muted"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <p className="text-base text-muted">
              No messages yet. Say hello!
            </p>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <ChatBubble
                key={msg.id}
                message={msg}
                isOwn={msg.sender_id === currentProfileId}
              />
            ))}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input area */}
      <div className="shrink-0 border-t border-border bg-white px-4 sm:px-6 py-3 relative">
        <div className="flex items-end gap-3">
          <textarea
            ref={inputRef}
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            rows={1}
            className="flex-1 resize-none border border-border rounded-xl py-3 px-4 text-base text-foreground placeholder:text-muted bg-card focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
            style={{ maxHeight: "120px" }}
          />
          <button
            type="button"
            onClick={handleSend}
            disabled={!inputValue.trim() || sending}
            title="Send message"
            aria-label="Send message"
            className="shrink-0 w-11 h-11 flex items-center justify-center bg-primary text-white rounded-xl hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
