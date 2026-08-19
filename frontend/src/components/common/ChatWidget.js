import React, { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { chatAPI } from "../../api/client";
import { APP_NAME } from "./statusConfig";

export const ChatWidget = ({ role: propRole, context = {} }) => {
  const { user, role: authRole } = useAuth();
  const { lang } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const messagesEndRef = useRef(null);

  const activeRole = propRole || authRole || user?.role || "citizen";

  const getInitialGreeting = useCallback(() => {
    if (lang === "hi") {
      if (activeRole === "citizen") {
        return `नमस्ते! मैं आपका ${APP_NAME} एआई सहायक हूँ। मैं आपको शिकायत ट्रैक करने, स्थानीय परियोजनाओं की स्थिति समझने या नागरिक सेवाओं से संबंधित सवालों के जवाब देने में मदद कर सकता हूँ।`;
      }
      if (activeRole === "officer") {
        return `नमस्ते अधिकारी ${user?.name || ""}! मैं शिकायतों की प्राथमिकता तय करने, फील्ड प्रगति का सारांश बनाने या SLA अनुपालन की जांच में आपकी सहायता कर सकता हूँ।`;
      }
      return `नमस्ते प्रशासक ${user?.name || ""}! मैं जिला स्वास्थ्य विश्लेषण, परियोजना जोखिम पूर्वानुमान और विसंगति निदान में त्वरित सहायता प्रदान कर सकता हूँ।`;
    }

    if (activeRole === "citizen") {
      return `Hi! I can help you track a complaint, understand project status, or answer questions about civic transparency.`;
    }
    if (activeRole === "officer") {
      return `Hello Officer ${user?.name || ""}. I can help you prioritize assigned grievances, summarize milestone remediation, or review SLA compliance.`;
    }
    return `Executive Intelligence online. I can assist with cross-district health scoring, financial anomaly diagnosis, and project risk forecasting.`;
  }, [activeRole, user?.name, lang]);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          sender: "bot",
          text: getInitialGreeting(),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
    }
  }, [getInitialGreeting, messages.length]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, loading]);

  const quickPrompts = {
    citizen: [
      lang === "hi" ? "शिकायत कैसे ट्रैक करें?" : "How do I track my grievance?",
      lang === "hi" ? "चल रही परियोजनाएं दिखाएं" : "Show active ward projects",
      lang === "hi" ? "सड़क की शिकायत कैसे दर्ज करें?" : "How to lodge a road hazard complaint?",
    ],
    officer: [
      lang === "hi" ? "लंबित शिकायतें दिखाएं" : "Show high priority assigned tickets",
      lang === "hi" ? "प्रगति रिपोर्ट कैसे दर्ज करें?" : "How do I log milestone fund progress?",
      lang === "hi" ? "7 दिनों से अधिक लंबित शिकायतें" : "List complaints overdue > 7 days",
    ],
    government: [
      lang === "hi" ? "जिला स्वास्थ्य स्कोर क्या है?" : "What is the district health index?",
      lang === "hi" ? "शीर्ष वित्तीय विसंगतियां समझाएं" : "Explain top fiscal anomaly flags",
      lang === "hi" ? "जोखिम वाली परियोजनाएं दिखाएं" : "List high-risk public schemes",
    ],
  };

  const handleSend = async (textToSend) => {
    const text = textToSend || inputMessage;
    if (!text || !text.trim() || loading) return;

    const userMsg = {
      id: Date.now().toString(),
      sender: "user",
      text: text.trim(),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setLoading(true);

    try {
      const mergedContext = {
        district_id: user?.district_id,
        ward: user?.ward,
        ...context,
      };

      const res = await chatAPI.sendMessage(text.trim(), activeRole, mergedContext);
      const botMsg = {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: res.data?.reply || "I have received your inquiry.",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error("Chat error:", err);
      let errorResponse = "Sorry, I am having trouble connecting to the civic intelligence engine. Please try again shortly.";

      if (err.response?.status === 429) {
        errorResponse = "You've reached the hourly question limit — try again in a bit.";
      }

      const errorMsg = {
        id: (Date.now() + 1).toString(),
        sender: "bot",
        text: errorResponse,
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleResetConversation = () => {
    setMessages([
      {
        id: Date.now().toString(),
        sender: "bot",
        text: getInitialGreeting(),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
  };

  const getRoleLabel = () => {
    if (activeRole === "government") return "Gov Admin";
    if (activeRole === "officer") return "Field Officer";
    return "Public Citizen";
  };

  return (
    <div className="fixed bottom-20 right-4 md:bottom-8 md:right-8 z-50 flex flex-col items-end print:hidden select-none">
      {/* 1. EXPANDED CHAT PANEL */}
      {isOpen && (
        <div
          className="chat-panel bg-surface-container-lowest border border-border-soft rounded-2xl shadow-2xl w-[320px] sm:w-[360px] h-[460px] flex flex-col mb-3 overflow-hidden origin-bottom-right transition-all duration-300 animate-fadeIn"
          id="chat-panel"
        >
          {/* Header */}
          <div className="bg-primary-container text-white px-4 py-3 flex justify-between items-center border-b border-border-soft">
            <div className="flex items-center gap-2 truncate">
              <div className="w-7 h-7 rounded-full bg-[#19A7CE] text-primary-container flex items-center justify-center shrink-0 font-bold">
                <span
                  className="material-symbols-outlined text-[16px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  smart_toy
                </span>
              </div>
              <div className="truncate">
                <div className="font-label-md text-label-md font-bold flex items-center gap-1.5 truncate">
                  <span>Civic Assistant</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20 text-white font-normal font-sans">
                    {getRoleLabel()}
                  </span>
                </div>
                <div className="text-[11px] text-white/70 font-sans">
                  Grounded with Gemini AI
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetConversation}
                title="Restart chat"
                className="text-white/80 hover:text-white transition-colors rounded-full p-1 hover:bg-white/10"
              >
                <span className="material-symbols-outlined text-[16px]">restart_alt</span>
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                className="text-white/80 hover:text-white transition-colors rounded-full p-1 hover:bg-white/10"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          </div>

          {/* Scrollable Message Area */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 bg-surface text-left">
            {messages.map((msg) => {
              const isBot = msg.sender === "bot";

              if (isBot) {
                return (
                  <div key={msg.id} className="flex items-start gap-2 max-w-[88%]">
                    <div className="w-6 h-6 rounded-full bg-primary-container flex items-center justify-center shrink-0 mt-1 shadow-xs">
                      <span
                        className="material-symbols-outlined text-[12px] text-white"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        smart_toy
                      </span>
                    </div>
                    <div>
                      <div className="bg-secondary-fixed text-primary-container font-body-sm text-body-sm p-3 rounded-2xl rounded-tl-sm border border-[#19A7CE]/20 leading-relaxed shadow-2xs">
                        {msg.text}
                      </div>
                      <span className="text-[10px] text-on-surface-variant/60 ml-1.5 mt-0.5 block font-mono">
                        {msg.time}
                      </span>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className="flex items-start gap-2 max-w-[85%] ml-auto flex-row-reverse"
                >
                  <div>
                    <div className="bg-surface-container-high text-on-surface font-body-sm text-body-sm p-3 rounded-2xl rounded-tr-sm leading-relaxed shadow-2xs">
                      {msg.text}
                    </div>
                    <span className="text-[10px] text-on-surface-variant/60 mr-1.5 mt-0.5 block text-right font-mono">
                      {msg.time}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Typing / Loading Bubble */}
            {loading && (
              <div className="flex items-start gap-2 max-w-[85%] animate-pulse">
                <div className="w-6 h-6 rounded-full bg-primary-container flex items-center justify-center shrink-0 mt-1">
                  <span
                    className="material-symbols-outlined text-[12px] text-white"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    smart_toy
                  </span>
                </div>
                <div className="bg-secondary-fixed text-primary-container font-body-sm p-3 rounded-2xl rounded-tl-sm border border-[#19A7CE]/20 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#19A7CE] animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-[#19A7CE] animate-bounce [animation-delay:0.2s]" />
                  <span className="w-2 h-2 rounded-full bg-[#19A7CE] animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts Carousel (Shown when 1 message in history) */}
          {messages.length <= 1 && (
            <div className="px-3 py-1.5 bg-surface-container-low border-t border-outline-variant/30 flex gap-1.5 overflow-x-auto no-scrollbar">
              {(quickPrompts[activeRole] || quickPrompts.citizen).map((prompt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="px-2.5 py-1 rounded-full bg-surface text-primary text-[11px] font-label-md whitespace-nowrap border border-outline-variant hover:bg-secondary-fixed hover:border-[#19A7CE] transition-all shadow-2xs shrink-0"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-2.5 bg-surface-container-lowest border-t border-border-soft flex items-center gap-2"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder={
                activeRole === "citizen"
                  ? "Ask about tickets, projects..."
                  : "Query data or diagnostic summaries..."
              }
              className="flex-1 bg-surface border border-border-soft rounded-full px-3.5 py-1.5 font-body-sm text-body-sm text-on-surface focus:outline-none focus:border-[#19A7CE] focus:ring-2 focus:ring-[#19A7CE]/20 transition-all placeholder:text-on-surface-variant/60"
            />

            <button
              type="submit"
              disabled={!inputMessage.trim() || loading}
              className="bg-[#19A7CE] text-white w-8 h-8 rounded-full flex items-center justify-center hover:bg-secondary transition-colors active:scale-95 shrink-0 shadow-sm disabled:opacity-40"
              title="Send message"
            >
              <span className="material-symbols-outlined text-[16px]">send</span>
            </button>
          </form>
        </div>
      )}

      {/* 2. COLLAPSED FLOATING LAUNCHER BUBBLE */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-[#19A7CE] hover:bg-secondary text-white shadow-xl flex items-center justify-center transition-all duration-200 active:scale-95 group relative border-2 border-white/40"
          title={`Open ${APP_NAME} AI Assistant`}
        >
          <span
            className="material-symbols-outlined text-2xl group-hover:scale-110 transition-transform"
            style={{ fontVariationSettings: "'FILL' 1" }}
          >
            smart_toy
          </span>

          {/* Online green indicator dot */}
          <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-success border-2 border-white rounded-full" />
        </button>
      )}
    </div>
  );
};

export default ChatWidget;
