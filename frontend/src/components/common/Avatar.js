import React from "react";

export const getInitials = (name) => {
  if (!name) return "OFF";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const Avatar = ({
  photoUrl,
  name = "User",
  size = "md",
  className = "",
}) => {
  const sizeClasses = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-12 h-12 text-base",
  };

  const currentSizeClass = sizeClasses[size] || sizeClasses.md;
  const initials = getInitials(name);

  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        className={`${currentSizeClass} rounded-full object-cover border border-outline-variant shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${currentSizeClass} rounded-full bg-primary-container text-on-primary flex items-center justify-center font-label-md font-bold shrink-0 shadow-xs ${className}`}
      title={name}
    >
      {initials}
    </div>
  );
};

export default Avatar;
