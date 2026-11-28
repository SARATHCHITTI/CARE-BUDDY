import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useAuth } from "../../context/AuthContext";
import AppHeader from "../../components/AppHeader";

const GEMINI_MODEL = "gemini-2.0-flash";
const SYSTEM_PROMPT =
  "You are CareBuddy, a friendly health information assistant. " +
  "Share general, informational guidance only. Never diagnose, never " +
  "prescribe a specific medicine or dose, and always encourage seeing a " +
  "real doctor for anything serious, sudden, or persistent. Keep answers " +
  "short and easy to read.";

// Chat session doc (id = patient uid), shape from seed data:
// { messages: [{ role: "user" | "model", text }], updatedAt,
//   lastPromptAt, lastMessageAt, messagesSincePrompt }
// The Gemini key is read from import.meta.env only — never hard-coded.
// If no key is configured, the chat explains that instead of faking a reply.
export default function HealthChat() {
  const { user, profile } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const bottomRef = useRef(null);

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  useEffect(() => {
    if (!user) return;
    (async () => {
      const snap = await getDoc(doc(db, "chatSessions", user.uid));
      if (snap.exists() && Array.isArray(snap.data().messages)) {
        setMessages(snap.data().messages);
      } else {
        setMessages([
          {
            role: "model",
            text: "Hi, I'm the CareBuddy assistant. Tell me what symptom you're noticing and I'll share some general information. I'm not a doctor, so anything serious always needs a real one.",
          },
        ]);
      }
      setLoaded(true);
    })();
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function saveMessages(next) {
    await setDoc(
      doc(db, "chatSessions", user.uid),
      {
        messages: next,
        updatedAt: serverTimestamp(),
        lastMessageAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  async function handleSend(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    if (!apiKey) {
      toast.error(
        "AI chat is not set up yet — the Gemini API key is missing. Ask the app owner to add VITE_GEMINI_API_KEY to the .env file."
      );
      return;
    }
    const withUser = [...messages, { role: "user", text }];
    setMessages(withUser);
    setInput("");
    setSending(true);
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: withUser.map((m) => ({
              role: m.role,
              parts: [{ text: m.text }],
            })),
          }),
        }
      );
      if (!res.ok) throw new Error(`Gemini request failed (${res.status})`);
      const data = await res.json();
      const reply =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || "")
          .join("")
          .trim() ||
        "Sorry, I couldn't come up with an answer just now. Please try again.";
      const next = [...withUser, { role: "model", text: reply }];
      setMessages(next);
      await saveMessages(next);
    } catch {
      toast.error("The assistant could not reply. Please try again.");
      // Keep the user's message on screen; it will be saved on the next
      // successful exchange.
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-6">
        <h1 className="font-display text-3xl font-medium text-ink">
          AI Health Chat
        </h1>
        <p className="mt-1 text-sm text-ink/60">
          General health information only — not a diagnosis. For anything
          serious, see a doctor.
        </p>
        {!apiKey && (
          <p className="mt-4 rounded-md bg-coral/10 px-3 py-2 text-sm text-coral">
            AI chat is not configured: no Gemini API key is set in the app
            environment. Messages can&apos;t be sent until it is added.
          </p>
        )}

        <div className="mt-6 flex-1 space-y-3">
          {!loaded ? (
            <p className="text-sm text-ink/60">Loading chat…</p>
          ) : (
            messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] rounded-md px-4 py-3 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-pine text-paper"
                      : "border border-line bg-white text-ink"
                  }`}
                >
                  {m.role === "model" ? (
                    <ReactMarkdown>{m.text}</ReactMarkdown>
                  ) : (
                    m.text
                  )}
                </div>
              </div>
            ))
          )}
          {sending && (
            <p className="text-sm text-ink/60">CareBuddy is thinking…</p>
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} className="mt-6 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe what you're noticing…"
            className="flex-1 rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:border-pine"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="rounded-md bg-pine px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-pine-dark disabled:opacity-60"
          >
            Send
          </button>
        </form>
        <p className="mt-2 text-xs text-ink/50">
          Signed in as {profile?.name || profile?.email}. Your chat history is
          saved to your account only.
        </p>
      </main>
    </div>
  );
}
