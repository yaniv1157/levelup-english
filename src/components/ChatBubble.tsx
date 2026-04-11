"use client";

import type { Message } from "@/types/database";

interface ChatBubbleProps {
  message: Message;
  isOwn: boolean;
}

function formatTime(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function ReadReceipt({ readAt }: { readAt: string | null }) {
  return (
    <span className={readAt ? "text-blue-500" : "text-gray-400"}>
      {readAt ? "\u2713\u2713" : "\u2713"}
    </span>
  );
}

export function ChatBubble({ message, isOwn }: ChatBubbleProps) {
  const isCallRequest = message.type === "call_request";

  if (isCallRequest) {
    return (
      <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-3`}>
        <div className="max-w-[80%] sm:max-w-[70%]">
          <div className="bg-gradient-to-br from-secondary/10 to-secondary/5 border border-secondary/20 rounded-2xl p-4">
            {/* Call icon */}
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-secondary/20 flex items-center justify-center">
                <svg
                  className="w-5 h-5 text-secondary"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                </svg>
              </div>
              <div>
                <p className="text-base font-medium text-foreground">
                  {isOwn ? "You requested a call" : "Call request"}
                </p>
                <p className="text-sm text-muted">{message.content}</p>
              </div>
            </div>

            {/* Action buttons - only show for incoming */}
            {!isOwn && (
              <div className="flex gap-2">
                <button
                  type="button"
                  className="flex-1 py-2.5 px-4 bg-success text-white text-base font-medium rounded-xl hover:opacity-90 transition-opacity"
                >
                  Accept Call
                </button>
                <button
                  type="button"
                  className="flex-1 py-2.5 px-4 bg-background-subtle text-foreground text-base font-medium rounded-xl hover:bg-border transition-colors"
                >
                  Decline
                </button>
              </div>
            )}

            {/* Timestamp */}
            <div
              className={`flex items-center gap-1.5 mt-2 ${
                isOwn ? "justify-end" : "justify-start"
              }`}
            >
              <span className="text-xs text-muted">
                {formatTime(message.created_at)}
              </span>
              {isOwn && <ReadReceipt readAt={message.read_at} />}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Regular text / voice_note message
  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-3`}>
      <div className="max-w-[80%] sm:max-w-[70%]">
        <div
          className={`px-4 py-2.5 ${
            isOwn
              ? "bg-primary text-white rounded-2xl rounded-tr-sm"
              : "bg-background-subtle text-foreground rounded-2xl rounded-tl-sm"
          }`}
        >
          {message.type === "voice_note" ? (
            <div className="flex items-center gap-2">
              <svg
                className={`w-5 h-5 ${isOwn ? "text-white/80" : "text-muted"}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                />
              </svg>
              <span className="text-base">Voice note</span>
            </div>
          ) : (
            <p className="text-base whitespace-pre-wrap break-words">
              {message.content}
            </p>
          )}
        </div>

        {/* Timestamp + read receipt */}
        <div
          className={`flex items-center gap-1.5 mt-1 px-1 ${
            isOwn ? "justify-end" : "justify-start"
          }`}
        >
          <span className="text-xs text-muted">
            {formatTime(message.created_at)}
          </span>
          {isOwn && <ReadReceipt readAt={message.read_at} />}
        </div>
      </div>
    </div>
  );
}
