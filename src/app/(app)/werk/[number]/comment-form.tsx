"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, ErrorText, textareaCls } from "@/components/ui";
import { addCommentAction } from "../../actions";

export function CommentForm({ number }: { number: number }) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  return (
    <form
      ref={ref}
      className="mt-3 space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        const body = String(new FormData(e.currentTarget).get("body") ?? "");
        start(async () => {
          const res = await addCommentAction({ number, body });
          if (!res.ok) return setError(res.error);
          ref.current?.reset();
          setError(undefined);
          router.refresh();
        });
      }}
    >
      <label htmlFor="comment" className="sr-only">Reactie</label>
      <textarea
        id="comment"
        name="body"
        rows={2}
        placeholder="Reageer hier in plaats van via WhatsApp"
        className={textareaCls}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) ref.current?.requestSubmit();
        }}
      />
      <ErrorText>{error}</ErrorText>
      <Button type="submit" size="sm" disabled={pending}>Reageren</Button>
    </form>
  );
}
