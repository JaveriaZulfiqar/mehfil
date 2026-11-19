import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/action-form";
import { EventFrame } from "@/components/event-frame";
import { loadMemberPage } from "@/server/page-context";
import { listQuestions } from "@/server/questions";
import { answerQuestionAction, askQuestionAction, deleteQuestionAction, voteQuestionAction } from "../../../extra-actions";

export default function QuestionsPage(props: PageProps<"/e/[slug]/questions">) {
  return (
    <Suspense fallback={<p className="p-8 text-center text-muted">Loading questions…</p>}>
      <Questions {...props} />
    </Suspense>
  );
}

async function Questions({ params }: PageProps<"/e/[slug]/questions">) {
  const { slug } = await params;
  const ctx = await loadMemberPage(slug);
  const { event, viewer, isHost } = ctx;
  if (event.type !== "seminar") notFound();
  const questions = await listQuestions(event, viewer);

  return (
    <EventFrame ctx={ctx} active="questions" title="Q&A" urdu="سوال جواب" subtitle="Ask the speakers. Upvote the questions you want answered first.">
      <section className="rounded-[var(--radius)] border border-border bg-surface p-4">
        <ActionForm action={askQuestionAction.bind(null, slug)} submitLabel="Ask" resetOnSuccess>
          <label className="text-sm font-medium">
            Your question
            <textarea
              name="body"
              required
              maxLength={300}
              rows={2}
              dir="auto"
              placeholder="What would you like to ask?"
              className="mt-1 w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 outline-none focus:ring-2 focus:ring-primary"
            />
          </label>
        </ActionForm>
      </section>

      {questions.length === 0 ? (
        <p className="rounded-[var(--radius)] border-2 border-dashed border-border p-6 text-center text-muted">No questions yet. Be the first!</p>
      ) : (
        <ul className="space-y-2">
          {questions.map((q) => (
            <li key={q.id} className={`flex items-start gap-3 rounded-[var(--radius)] border border-border bg-surface p-3 ${q.answered ? "opacity-70" : ""}`}>
              <form action={voteQuestionAction.bind(null, slug)}>
                <input type="hidden" name="id" value={q.id} />
                <button
                  type="submit"
                  aria-pressed={q.voted}
                  aria-label={`${q.voted ? "Remove your upvote from" : "Upvote"} this question`}
                  className="flex min-w-12 flex-col items-center rounded-lg border-2 border-primary px-2 py-1 text-sm font-bold text-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  <span aria-hidden="true">▲</span>
                  {q.votes}
                </button>
              </form>
              <div className="min-w-0 flex-1">
                <p dir="auto" className="font-medium">
                  {q.body}
                </p>
                <p className="text-xs text-muted">
                  Asked by <span dir="auto">{q.askerName ?? "a former guest"}</span>
                  {q.answered ? " · Answered ✓" : ""}
                </p>
                <div className="mt-2 flex gap-2">
                  {isHost ? (
                    <form action={answerQuestionAction.bind(null, slug)}>
                      <input type="hidden" name="id" value={q.id} />
                      <button type="submit" className="rounded-full border border-border px-3 py-1 text-xs">
                        {q.answered ? "Reopen" : "Mark answered"}
                      </button>
                    </form>
                  ) : null}
                  {q.canDelete ? (
                    <form action={deleteQuestionAction.bind(null, slug)}>
                      <input type="hidden" name="id" value={q.id} />
                      <button type="submit" aria-label="Remove question" className="rounded-full border border-border px-3 py-1 text-xs">
                        Remove
                      </button>
                    </form>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </EventFrame>
  );
}
