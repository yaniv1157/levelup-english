"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase-browser";
import type { Message, MessageType } from "@/types/database";
import type { RealtimeChannel } from "@supabase/supabase-js";

const INITIAL_MESSAGE_COUNT = 50;

interface UseRealtimeChatReturn {
  messages: Message[];
  sendMessage: (content: string, type?: MessageType) => Promise<void>;
  loading: boolean;
}

export function useRealtimeChat(chatPartnerId: string): UseRealtimeChatReturn {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentProfileId, setCurrentProfileId] = useState<string | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const supabaseRef = useRef(createClient());

  // Get the current user's profile ID
  useEffect(() => {
    const fetchCurrentProfile = async () => {
      const supabase = supabaseRef.current;
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      const profile = profileData as { id: string } | null;
      if (profile) {
        setCurrentProfileId(profile.id);
      }
    };

    fetchCurrentProfile();
  }, []);

  // Mark messages as read
  const markMessagesAsRead = useCallback(
    async (myId: string, partnerId: string) => {
      const supabase = supabaseRef.current;
      const now = new Date().toISOString();

      await supabase
        .from("messages")
        .update({ read_at: now } as never)
        .eq("sender_id", partnerId)
        .eq("receiver_id", myId)
        .is("read_at", null);
    },
    []
  );

  // Load initial messages
  useEffect(() => {
    if (!currentProfileId || !chatPartnerId) return;

    const loadMessages = async () => {
      setLoading(true);
      const supabase = supabaseRef.current;

      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(
          `and(sender_id.eq.${currentProfileId},receiver_id.eq.${chatPartnerId}),and(sender_id.eq.${chatPartnerId},receiver_id.eq.${currentProfileId})`
        )
        .order("created_at", { ascending: true })
        .limit(INITIAL_MESSAGE_COUNT);

      if (error) {
        console.error("Failed to load messages:", error);
        setLoading(false);
        return;
      }

      setMessages((data ?? []) as Message[]);
      setLoading(false);

      // Mark unread messages from partner as read
      markMessagesAsRead(currentProfileId, chatPartnerId);
    };

    loadMessages();
  }, [currentProfileId, chatPartnerId, markMessagesAsRead]);

  // Subscribe to real-time INSERT events
  useEffect(() => {
    if (!currentProfileId || !chatPartnerId) return;

    const supabase = supabaseRef.current;

    const channel = supabase
      .channel(`chat:${currentProfileId}:${chatPartnerId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const newMessage = payload.new as Message;

          // Only include messages between the two users
          const isBetweenUs =
            (newMessage.sender_id === currentProfileId &&
              newMessage.receiver_id === chatPartnerId) ||
            (newMessage.sender_id === chatPartnerId &&
              newMessage.receiver_id === currentProfileId);

          if (!isBetweenUs) return;

          setMessages((prev) => {
            // Prevent duplicates
            if (prev.some((msg) => msg.id === newMessage.id)) return prev;
            return [...prev, newMessage];
          });

          // Auto-mark as read if the message is from partner
          if (newMessage.sender_id === chatPartnerId) {
            markMessagesAsRead(currentProfileId, chatPartnerId);
          }
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [currentProfileId, chatPartnerId, markMessagesAsRead]);

  // Send a message
  const sendMessage = useCallback(
    async (content: string, type: MessageType = "text") => {
      if (!currentProfileId || !chatPartnerId) return;
      if (!content.trim() && type === "text") return;

      const supabase = supabaseRef.current;

      const { error } = await supabase.from("messages").insert({
        sender_id: currentProfileId,
        receiver_id: chatPartnerId,
        content: content.trim(),
        type,
        read_at: null,
      } as never);

      if (error) {
        console.error("Failed to send message:", error);
      }
    },
    [currentProfileId, chatPartnerId]
  );

  return { messages, sendMessage, loading };
}
