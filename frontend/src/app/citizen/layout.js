"use client";

import React from "react";
import { ChatWidget } from "../../components/common/ChatWidget";

export default function CitizenLayout({ children }) {
  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col justify-between relative">
      <div className="flex-1">{children}</div>
      <ChatWidget role="citizen" />
    </div>
  );
}
