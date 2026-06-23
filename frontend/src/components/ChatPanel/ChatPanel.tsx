import { FormEvent, useState } from "react";
import { MessageCircle, Send } from "lucide-react";
import type { ChatMessage } from "../../types/game";

interface Props {
  messages: ChatMessage[];
  disabled: boolean;
  onSend: (message: string) => void;
}

export function ChatPanel({ messages, disabled, onSend }: Props) {
  const [message, setMessage] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!message.trim()) return;
    onSend(message);
    setMessage("");
  };

  return (
    <section className="rounded-lg border border-slate-200 bg-white/90 p-4 shadow-token">
      <div className="mb-3 flex items-center gap-2 text-slate-950">
        <MessageCircle size={18} />
        <h2 className="text-sm font-black uppercase tracking-normal">Chat</h2>
      </div>
      <div className="mb-3 max-h-48 space-y-2 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <p className="text-sm font-semibold text-slate-500">Room chat is empty.</p>
        ) : (
          messages.map((item) => (
            <div key={item.id} className="rounded-lg bg-slate-50 px-3 py-2">
              <div className="flex items-center justify-between gap-2">
                <strong className="truncate text-xs font-black text-slate-800">{item.username}</strong>
                <span className="text-[11px] font-semibold text-slate-400">
                  {new Date(item.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-700">{item.message}</p>
            </div>
          ))
        )}
      </div>
      <form onSubmit={submit} className="flex gap-2">
        <input
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          disabled={disabled}
          maxLength={300}
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-slate-900"
          placeholder="Message"
        />
        <button
          disabled={disabled || !message.trim()}
          className="grid h-10 w-10 place-items-center rounded-lg bg-slate-950 text-white disabled:cursor-not-allowed disabled:bg-slate-300"
          aria-label="Send message"
          title="Send"
        >
          <Send size={16} />
        </button>
      </form>
    </section>
  );
}

