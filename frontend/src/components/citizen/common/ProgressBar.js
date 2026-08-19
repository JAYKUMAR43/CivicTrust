import React from "react";

export const ProgressBar = ({ progress = 0, size = "md", className = "" }) => {
  const clampedProgress = Math.min(100, Math.max(0, Math.round(progress || 0)));

  const getBarColor = () => {
    if (clampedProgress >= 100) return "bg-success";
    if (clampedProgress <= 0) return "bg-outline-variant";
    return "bg-secondary";
  };

  const heightClass = size === "lg" ? "h-[8px]" : "h-2";

  return (
    <div
      className={`w-full bg-surface-container-high ${heightClass} rounded-full overflow-hidden ${className}`}
    >
      <div
        className={`${getBarColor()} h-full rounded-full transition-all duration-500 ease-out`}
        style={{ width: `${clampedProgress}%` }}
      />
    </div>
  );
};

export default ProgressBar;
