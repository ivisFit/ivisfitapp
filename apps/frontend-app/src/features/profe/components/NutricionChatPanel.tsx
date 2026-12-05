"use client";
import { FeedbackModal } from "@/components/FeedbackModal";

import { useState } from "react";
import { Button } from "@/components";
import { apiFetch } from "@/lib/api";
import type { NutricionChatResponse } from "@/features/alumna/types/plan-nutricional";
type NutricionChatPanelProps = {
  alumnaId?: string;
  planId?: string;
  title: string;
};

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

export function NutricionChatPanel({
  alumnaId,
  planId,
  title,
}: NutricionChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSend(event: React.FormEvent) {
    event.preventDefault();
    const mensaje = input.trim();
    if (!mensaje || loading) return;

    const userMessage: ChatMessage = {
      id: `${Date.now()}-user`,
      role: "user",
      text: mensaje,
    };

    setMessages((current) => [...current, userMessage]);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const data = await apiFetch<NutricionChatResponse>(
        "/api/plan-nutricional/chat",
        {
          method: "POST",
          body: JSON.stringify({
            mensaje,
            rol: "profe",
            alumnaId,
            planId,
          }),
        },
      );

      setMessages((current) => [
        ...current,
        {
          id: `${Date.now()}-assistant`,
          role: "assistant",
          text: data.reply,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo enviar el mensaje",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="nutricion-chat-panel">
      <h4>{title}</h4>
      <div className="nutricion-chat-panel__messages">
        {messages.length === 0 ? (
          <p className="alumnas-panel__status">
            Pedí un resumen, sugerencias o ayuda para ajustar el plan.
          </p>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`nutricion-chat-panel__message nutricion-chat-panel__message--${message.role}`}
            >
              {message.text}
            </div>
          ))
        )}
      </div>
      <FeedbackModal message={error} />
      <form className="nutricion-chat-panel__form" onSubmit={(event) => void handleSend(event)}>
        <textarea
          className="nutricion-chat-panel__input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Escribí tu consulta..."
          rows={3}
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          {loading ? "Enviando..." : "Enviar"}
        </Button>
      </form>
    </section>
  );
}
