import { and, count, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { memberships, questionVotes, questions, type Event, type Membership } from "@/db/schema";
import { ForbiddenError } from "./forbidden";
import { enforce } from "./rate-limit";
import { isHost } from "./session";

const MAX_QUESTIONS = 300;

export interface QuestionView {
  id: string;
  body: string;
  askerName: string | null;
  votes: number;
  voted: boolean;
  answered: boolean;
  canDelete: boolean;
}

export async function listQuestions(event: Event, viewer: Membership): Promise<QuestionView[]> {
  const rows = await getDb()
    .select({
      id: questions.id,
      body: questions.body,
      answered: questions.answered,
      askerId: questions.askerId,
      askerName: memberships.displayName,
      createdAt: questions.createdAt,
      votes: sql<number>`(select count(*)::int from question_votes v where v.question_id = ${questions.id})`,
      voted: sql<boolean>`exists (select 1 from question_votes v where v.question_id = ${questions.id} and v.membership_id = ${viewer.id})`,
    })
    .from(questions)
    .leftJoin(memberships, eq(memberships.id, questions.askerId))
    .where(eq(questions.eventId, event.id));
  const host = isHost(viewer);
  return rows
    .map((r) => ({
      id: r.id,
      body: r.body,
      askerName: r.askerName,
      votes: r.votes,
      voted: r.voted,
      answered: r.answered,
      canDelete: host || r.askerId === viewer.id,
      createdAt: r.createdAt.getTime(),
    }))
    // Open questions first, most-voted on top; answered ones sink to the bottom.
    .sort((a, b) => Number(a.answered) - Number(b.answered) || b.votes - a.votes || a.createdAt - b.createdAt)
    .map((q) => ({ id: q.id, body: q.body, askerName: q.askerName, votes: q.votes, voted: q.voted, answered: q.answered, canDelete: q.canDelete }));
}

export async function askQuestion(event: Event, viewer: Membership, body: string): Promise<void> {
  await enforce(`question:${viewer.id}`, 10, 600);
  const db = getDb();
  const [{ n }] = await db.select({ n: count() }).from(questions).where(eq(questions.eventId, event.id));
  if (n >= MAX_QUESTIONS) throw new ForbiddenError("The question box is full");
  const [q] = await db.insert(questions).values({ eventId: event.id, askerId: viewer.id, body }).returning({ id: questions.id });
  await db.insert(questionVotes).values({ questionId: q.id, membershipId: viewer.id }).onConflictDoNothing();
}

export async function toggleQuestionVote(event: Event, viewer: Membership, questionId: string): Promise<void> {
  await enforce(`qvote:${viewer.id}`, 120, 600);
  const db = getDb();
  const [q] = await db
    .select({ id: questions.id })
    .from(questions)
    .where(and(eq(questions.id, questionId), eq(questions.eventId, event.id)))
    .limit(1);
  if (!q) throw new ForbiddenError("Unknown question");
  const removed = await db
    .delete(questionVotes)
    .where(and(eq(questionVotes.questionId, questionId), eq(questionVotes.membershipId, viewer.id)))
    .returning({ id: questionVotes.questionId });
  if (removed.length === 0) await db.insert(questionVotes).values({ questionId, membershipId: viewer.id }).onConflictDoNothing();
}

export async function toggleAnswered(event: Event, questionId: string): Promise<void> {
  const db = getDb();
  const [q] = await db
    .select()
    .from(questions)
    .where(and(eq(questions.id, questionId), eq(questions.eventId, event.id)))
    .limit(1);
  if (!q) return;
  await db.update(questions).set({ answered: !q.answered }).where(eq(questions.id, questionId));
}

export async function deleteQuestion(event: Event, viewer: Membership, questionId: string): Promise<void> {
  const db = getDb();
  const [q] = await db
    .select()
    .from(questions)
    .where(and(eq(questions.id, questionId), eq(questions.eventId, event.id)))
    .limit(1);
  if (!q) return;
  if (!isHost(viewer) && q.askerId !== viewer.id) throw new ForbiddenError("Only the asker, or a host, can remove this");
  await db.delete(questions).where(eq(questions.id, questionId));
}
