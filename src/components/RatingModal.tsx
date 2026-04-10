"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import { StarRating } from "@/components/ui/StarRating";

interface RatingModalProps {
  conversationId: string;
  revieweeId: string;
  onClose: () => void;
}

export function RatingModal({
  conversationId,
  revieweeId,
  onClose,
}: RatingModalProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async () => {
    if (rating === 0) return;

    setSubmitting(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    // Save review
    const { error: reviewError } = await supabase.from("reviews").insert({
      conversation_id: conversationId,
      reviewer_id: user.id,
      reviewee_id: revieweeId,
      rating,
      comment: comment.trim() || null,
    } as never);

    if (reviewError) {
      console.error("Failed to submit review:", reviewError);
    }

    // Update conversation status
    await supabase
      .from("conversations")
      .update({
        status: "completed",
        ended_at: new Date().toISOString(),
      } as never)
      .eq("id", conversationId);

    // Update reviewee average rating
    const { data: reviews } = await supabase
      .from("reviews")
      .select("rating")
      .eq("reviewee_id", revieweeId);

    if (reviews && reviews.length > 0) {
      const avgRating =
        reviews.reduce(
          (sum: number, r: { rating: number }) => sum + r.rating,
          0
        ) / reviews.length;
      await supabase
        .from("profiles")
        .update({ rating_avg: Math.round(avgRating * 10) / 10 } as never)
        .eq("user_id", revieweeId);
    }

    setSubmitting(false);
    router.push("/members");
  };

  const handleSkip = async () => {
    const supabase = createClient();
    await supabase
      .from("conversations")
      .update({
        status: "completed",
        ended_at: new Date().toISOString(),
      } as never)
      .eq("id", conversationId);

    router.push("/members");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl border border-border p-8 w-full max-w-md shadow-xl">
        <h2 className="text-xl font-bold text-foreground text-center mb-6">
          How was your conversation?
        </h2>

        {/* Star rating */}
        <div className="flex justify-center mb-6">
          <StarRating
            rating={rating}
            size="lg"
            interactive
            onChange={setRating}
          />
        </div>

        {/* Comment */}
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share your experience (optional)..."
          rows={3}
          className="w-full border border-border rounded-lg px-4 py-3 text-base text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none mb-6"
        />

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleSkip}
            className="flex-1 py-3 px-4 rounded-lg border border-border text-base font-medium text-muted hover:bg-gray-50 transition-colors"
          >
            Skip
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={rating === 0 || submitting}
            className="flex-1 py-3 px-4 rounded-lg bg-primary text-white text-base font-medium hover:bg-primary-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "Submitting..." : "Submit"}
          </button>
        </div>
      </div>
    </div>
  );
}
