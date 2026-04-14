"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MessageCircle,
  Send,
  X,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export function AIChatPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hi! I can help you design your ad creative. Try things like:\n\n- \"Make the headline bigger and bolder\"\n- \"Change the background to a gradient\"\n- \"Add a sale badge in the corner\"\n- \"Suggest a color scheme for a food brand\"\n\n(AI integration coming soon)",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");

  const handleSend = () => {
    if (!input.trim()) return;

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input,
      timestamp: new Date(),
    };

    const assistantMsg: Message = {
      id: `ai-${Date.now()}`,
      role: "assistant",
      content:
        "AI integration is not yet wired up. This panel will connect to an LLM to interpret your design instructions and apply them to the canvas automatically.",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput("");
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 z-40 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full p-3 shadow-lg transition-colors"
        title="AI Assistant"
      >
        <Sparkles className="h-5 w-5" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 w-80 bg-neutral-900 border border-neutral-700 rounded-xl shadow-2xl flex flex-col max-h-[500px]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-neutral-700">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-400" />
          <span className="text-sm font-medium text-neutral-200">
            AI Assistant
          </span>
          <span className="text-[9px] bg-indigo-600/30 text-indigo-300 px-1.5 py-0.5 rounded-full">
            Beta
          </span>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="text-neutral-500 hover:text-neutral-300"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-[200px]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${
              msg.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] rounded-lg px-3 py-2 text-xs whitespace-pre-wrap ${
                msg.role === "user"
                  ? "bg-indigo-600 text-white"
                  : "bg-neutral-800 text-neutral-300"
              }`}
            >
              {msg.content}
              {msg.role === "assistant" && msg.id !== "welcome" && (
                <div className="mt-2 pt-2 border-t border-neutral-700">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-[10px] text-indigo-400 hover:text-indigo-300"
                    disabled
                  >
                    Apply to Canvas
                  </Button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Input */}
      <div className="p-2 border-t border-neutral-700">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-1.5"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe what you want..."
            className="h-8 text-xs bg-neutral-800 border-neutral-700 text-neutral-200"
          />
          <Button
            type="submit"
            size="sm"
            className="h-8 w-8 p-0 bg-indigo-600 hover:bg-indigo-500"
            disabled={!input.trim()}
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </form>
      </div>
    </div>
  );
}
