"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase-browser";
import type { CefrLevel } from "@/types/database";
import type { RealtimeChannel } from "@supabase/supabase-js";

interface PresenceState {
  user_id: string;
  cefr_level: CefrLevel | null;
  is_available: boolean;
}

export function usePresence(userId: string | null, cefrLevel: CefrLevel | null) {
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!userId) return;

    const supabase = createClient();
    const channel = supabase.channel("presence:online", {
      config: { presence: { key: userId } },
    });
    channelRef.current = channel;

    channel.on("presence", { event: "sync" }, () => {
      const presenceState = channel.presenceState<PresenceState>();
      const ids: string[] = [];

      for (const key of Object.keys(presenceState)) {
        const presences = presenceState[key];
        for (const presence of presences) {
          if (presence.user_id && !ids.includes(presence.user_id)) {
            ids.push(presence.user_id);
          }
        }
      }

      setOnlineUserIds(ids);
    });

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track({
          user_id: userId,
          cefr_level: cefrLevel,
          is_available: true,
        });

        await supabase
          .from("profiles")
          .update({ is_online: true, last_seen_at: new Date().toISOString() } as never)
          .eq("user_id", userId);
      }
    });

    return () => {
      const cleanup = async () => {
        if (channelRef.current) {
          await channelRef.current.untrack();
        }

        await supabase
          .from("profiles")
          .update({ is_online: false, last_seen_at: new Date().toISOString() } as never)
          .eq("user_id", userId);

        supabase.removeChannel(channel);
      };

      cleanup();
    };
  }, [userId, cefrLevel]);

  return { onlineUserIds };
}
