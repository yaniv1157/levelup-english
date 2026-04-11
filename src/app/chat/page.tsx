"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase-browser";
import type { Message, Profile } from "@/types/database";

interface ConversationPreview {
  partnerId: string;
  partnerProfile: Profile;
  lastMessage: Message;
  unreadCount: number;
}

function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMinutes < 1) return "now";
  if (diffMinutes < 60) return `${diffMinutes}m`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays < 7) return `${diffDays}d`;

  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function truncateMessage(content: string, maxLength: number = 45): string {
  if (content.length <= maxLength) return content;
  return content.slice(0, maxLength).trimEnd() + "...";
}

function ConversationSkeleton() {
  return (
    <div className="flex items-center gap-3 px-5 py-4 animate-pulse">
      <div className="w-12 h-12 rounded-full bg-border shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="h-4 bg-border rounded w-32 mb-2" />
        <div className="h-3.5 bg-background-subtle rounded w-48" />
      </div>
      <div className="h-3 bg-background-subtle rounded w-8" />
    </div>
  );
}

export default function ChatListPage() {
  const [conversations, setConversations] = useState<ConversationPreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentProfileId, setCurrentProfileId] = useState<string | null>(null);

  useEffect(() => {
    const fetchConversations = async () => {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: myProfileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      const myProfile = myProfileData as Profile | null;
      if (!myProfile) {
        setLoading(false);
        return;
      }

      const myId = myProfile.id;
      setCurrentProfileId(myId);

      const { data: allMessagesData, error } = await supabase
        .from("messages")
        .select("*")
        .or(`sender_id.eq.${myId},receiver_id.eq.${myId}`)
        .order("created_at", { ascending: false });

      const allMessages = (allMessagesData ?? []) as Message[];

      if (error) {
        console.error("Failed to fetch messages:", error);
        setLoading(false);
        return;
      }

      if (allMessages.length === 0) {
        setLoading(false);
        return;
      }

      const partnerMap = new Map<
        string,
        { lastMessage: Message; unreadCount: number }
      >();

      for (const msg of allMessages) {
        const partnerId =
          msg.sender_id === myId ? msg.receiver_id : msg.sender_id;

        if (!partnerMap.has(partnerId)) {
          partnerMap.set(partnerId, { lastMessage: msg, unreadCount: 0 });
        }

        if (msg.sender_id === partnerId && !msg.read_at) {
          const entry = partnerMap.get(partnerId)!;
          entry.unreadCount += 1;
        }
      }

      const partnerIds = Array.from(partnerMap.keys());
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("*")
        .in("id", partnerIds);

      const profiles = (profilesData ?? []) as Profile[];
      if (profiles.length === 0) {
        setLoading(false);
        return;
      }

      const profileMap = new Map<string, Profile>();
      for (const profile of profiles) {
        profileMap.set(profile.id, profile);
      }

      const previews: ConversationPreview[] = [];
      for (const [partnerId, data] of partnerMap) {
        const partnerProfile = profileMap.get(partnerId);
        if (!partnerProfile) continue;

        previews.push({
          partnerId,
          partnerProfile,
          lastMessage: data.lastMessage,
          unreadCount: data.unreadCount,
        });
      }

      previews.sort(
        (a, b) =>
          new Date(b.lastMessage.created_at).getTime() -
          new Date(a.lastMessage.created_at).getTime()
      );

      setConversations(previews);
      setLoading(false);
    };

    fetchConversations();
  }, []);

  const filteredConversations = useMemo(() => {
    if (!searchQuery.trim()) return conversations;
    const query = searchQuery.toLowerCase();
    return conversations.filter((conv) =>
      conv.partnerProfile.display_name?.toLowerCase().includes(query)
    );
  }, [conversations, searchQuery]);

  return (
    <div className="min-h-screen bg-background">
      <div className="flex h-screen">
        {/* Sidebar / conversation list */}
        <div className="w-full md:w-[320px] md:border-r border-border bg-background-subtle flex flex-col shrink-0">
          {/* Header */}
          <div className="px-5 pt-6 pb-3">
            <h1 className="text-2xl font-bold text-foreground mb-1">Chat</h1>
            <p className="text-base text-muted">Your conversations</p>
          </div>

          {/* Search */}
          <div className="px-5 pb-4">
            <div className="relative">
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
                placeholder="Search by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-full bg-background-subtle border border-border text-foreground text-base placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
              />
            </div>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <>
                {Array.from({ length: 5 }, (_, i) => (
                  <ConversationSkeleton key={i} />
                ))}
              </>
            ) : filteredConversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 px-5 text-center">
                <div className="w-16 h-16 rounded-full bg-background-subtle flex items-center justify-center mb-4">
                  <svg
                    className="w-8 h-8 text-muted"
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
                <h2 className="text-lg font-semibold text-foreground mb-2">
                  No conversations yet
                </h2>
                <p className="text-base text-muted mb-6 max-w-sm">
                  Find someone to talk to and start practicing your English!
                </p>
                <Link
                  href="/members"
                  className="px-6 py-3 bg-primary text-white text-base font-medium rounded-xl hover:bg-primary-hover transition-colors"
                >
                  Find Members
                </Link>
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <Link
                  key={conv.partnerId}
                  href={`/chat/${conv.partnerId}`}
                  className="flex items-center gap-3 px-5 py-4 border-b border-border hover:bg-card transition-colors"
                >
                  {/* Avatar */}
                  <div className="relative shrink-0">
                    {conv.partnerProfile.avatar_url ? (
                      <img
                        src={conv.partnerProfile.avatar_url}
                        alt={conv.partnerProfile.display_name || "User"}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-white text-lg font-medium">
                        {conv.partnerProfile.display_name?.[0]?.toUpperCase() ||
                          "U"}
                      </div>
                    )}
                    {conv.partnerProfile.is_online && (
                      <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-success border-2 border-background-subtle rounded-full" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-base font-semibold text-foreground truncate">
                        {conv.partnerProfile.display_name || "Unknown"}
                      </span>
                      <span className="text-xs text-muted shrink-0 ml-2">
                        {formatRelativeTime(conv.lastMessage.created_at)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <p
                        className={`text-sm truncate ${
                          conv.unreadCount > 0
                            ? "text-foreground font-medium"
                            : "text-muted"
                        }`}
                      >
                        {conv.lastMessage.sender_id === currentProfileId && (
                          <span className="text-muted">You: </span>
                        )}
                        {conv.lastMessage.type === "call_request"
                          ? "Call request"
                          : conv.lastMessage.type === "voice_note"
                            ? "Voice note"
                            : truncateMessage(conv.lastMessage.content)}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="ml-2 shrink-0 min-w-[20px] h-5 px-1.5 bg-primary text-white text-xs font-medium rounded-full flex items-center justify-center">
                          {conv.unreadCount > 99 ? "99+" : conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Main area placeholder (desktop only) */}
        <div className="hidden md:flex flex-1 items-center justify-center bg-background">
          <div className="text-center">
            <div className="w-20 h-20 rounded-full bg-background-subtle flex items-center justify-center mx-auto mb-4">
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
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-foreground mb-2">
              Select a conversation
            </h2>
            <p className="text-base text-muted">
              Choose a chat from the sidebar to start messaging
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
