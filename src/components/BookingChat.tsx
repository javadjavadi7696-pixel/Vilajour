import { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "./Icons";
import { ApiError, apiGet, apiPost } from "../lib/api";

type ChatMessage = {
  id: string;
  from: "guest" | "host";
  name: string;
  text: string;
  at: string;
};

type Props = {
  code: string;
  /** توکن مهمانی که بدون ورود رزرو کرده است. */
  token?: string;
  /** نقش کاربر در این چت؛ برای نمایش پیام‌های خودش. */
  role: "guest" | "host";
  open?: boolean;
};

/** چت داخلی مهمان و میزبان برای یک رزرو. */
export function BookingChat({ code, token, role, open = true }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const listRef = useRef<HTMLDivElement | null>(null);

  const load = useCallback(async () => {
    try {
      const params = `booking_messages&code=${encodeURIComponent(code)}${token ? `&token=${encodeURIComponent(token)}` : ""}`;
      const result = await apiGet<{ messages: ChatMessage[] }>(
        params,
        token ? { "X-Booking-Token": token } : undefined,
      );
      setMessages(result.messages ?? []);
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "دریافت پیام‌ها ممکن نشد.");
    } finally {
      setLoading(false);
    }
  }, [code, token]);

  useEffect(() => {
    if (!open) return;
    void load();
    const timer = window.setInterval(() => void load(), 15000);
    return () => window.clearInterval(timer);
  }, [open, load]);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  if (!open) return null;

  const send = async () => {
    const value = text.trim();
    if (!value) return;
    setSending(true);
    try {
      const result = await apiPost<{ messages: ChatMessage[] }>("booking_message", {
        code,
        token,
        text: value.slice(0, 1000),
      });
      setMessages(result.messages ?? []);
      setText("");
      setError("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "ارسال پیام انجام نشد.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="panel vj-chat">
      <div className="vj-chat-head">
        <Icon name="chat" size={18} />
        <strong>چت با {role === "guest" ? "میزبان" : "مهمان"}</strong>
      </div>

      <div className="vj-chat-list" ref={listRef}>
        {loading ? (
          <p className="vj-chat-empty">در حال دریافت پیام‌ها…</p>
        ) : messages.length === 0 ? (
          <p className="vj-chat-empty">هنوز پیامی رد و بدل نشده است؛ اولین پیام را بنویسید.</p>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`vj-chat-msg ${message.from === role ? "is-mine" : "is-other"}`}
            >
              <span className="vj-chat-meta">{message.from === role ? "شما" : message.name}</span>
              <p>{message.text}</p>
            </div>
          ))
        )}
      </div>

      {error && <p className="vj-chat-error">{error}</p>}

      <div className="vj-chat-form">
        <input
          className="input"
          value={text}
          maxLength={1000}
          placeholder="پیام خود را بنویسید…"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void send();
            }
          }}
        />
        <button type="button" className="btn btn-primary btn-sm" disabled={sending || !text.trim()} onClick={() => void send()}>
          {sending ? "در حال ارسال…" : "ارسال"}
        </button>
      </div>
    </section>
  );
}
