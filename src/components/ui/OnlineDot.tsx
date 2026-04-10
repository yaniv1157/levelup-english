interface OnlineDotProps {
  isOnline: boolean;
  lastSeen?: string | null;
  size?: "sm" | "md" | "lg";
}

export function OnlineDot({ isOnline, size = "md" }: OnlineDotProps) {
  const sizeClasses = { sm: "w-2.5 h-2.5", md: "w-3 h-3", lg: "w-4 h-4" };

  return (
    <span
      className={`inline-block rounded-full border-2 border-white ${sizeClasses[size]} ${
        isOnline ? "bg-green-500" : "bg-gray-400"
      }`}
      title={isOnline ? "Online" : "Offline"}
    />
  );
}
