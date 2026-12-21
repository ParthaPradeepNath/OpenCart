import { useState } from "react";

import { toast } from "notch-toast";

import { api } from "@/services/api-client";
import { cn } from "@/utils/cn";

export function NewsletterForm({ className }: { className?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">(
    "idle"
  );
  const [message, setMessage] = useState("");
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || state === "sending") return;
    setState("sending");
    try {
      await api.post<{ ok: boolean }>("/api/store/newsletter", {
        email: email.trim(),
      });
      setState("done");
      setMessage("You're on the list. One email a month, nothing else.");
      setEmail("");
      toast.success("You're on the list");
    } catch {
      setState("error");
      setMessage("That email didn't go through. Try again in a moment.");
      toast.error("Couldn't subscribe that email", { dismissible: true });
    }
  };
  return (
    <div className={className}>
      {" "}
      <form
        onSubmit={submit}
        className="border-line bg-surface focus-within:border-line-strong flex items-center gap-2 rounded-full border p-1.5 pl-4 transition-colors sm:pl-5"
      >
        {" "}
        <input
          type="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setState("idle");
          }}
          placeholder="Enter email address"
          className="placeholder:text-subtle h-9 min-w-0 flex-1 bg-transparent text-[13px] outline-none"
          aria-label="Email address"
        />{" "}
        <button
          type="submit"
          disabled={state === "sending"}
          className="btn-primary h-9 shrink-0 rounded-full px-4 text-[12.5px] font-medium disabled:opacity-60"
        >
          {" "}
          {state === "sending" ? "Adding…" : "Subscribe"}{" "}
        </button>{" "}
      </form>{" "}
      {state === "done" || state === "error" ? (
        <p
          role="status"
          className={cn(
            "mt-2.5 text-[11px]",
            state === "error" ? "text-danger" : "text-success"
          )}
        >
          {" "}
          {message}{" "}
        </p>
      ) : null}{" "}
    </div>
  );
}
