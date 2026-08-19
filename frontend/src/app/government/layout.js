"use client";

import React from "react";
import { ChatWidget } from "../../components/common/ChatWidget";

export default function GovernmentLayout({ children }) {
  return (
    <div className="min-h-screen bg-background text-on-background relative">
      <div>{children}</div>
      <ChatWidget role="government" />
    </div>
  );
}
