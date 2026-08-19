"use client";

import React from "react";
import { ChatWidget } from "../../components/common/ChatWidget";

export default function OfficerLayout({ children }) {
  return (
    <div className="min-h-screen bg-gov-bg relative">
      <div>{children}</div>
      <ChatWidget role="officer" />
    </div>
  );
}
