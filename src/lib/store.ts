import "server-only";
import { getSupabase } from "./supabase";
import type { InsightRecord, ReviewRecord } from "./ai/schema";

// In-memory fallback when Supabase is not configured (resets when the server instance restarts).
const g = globalThis as unknown as { __insights?: InsightRecord[]; __reviews?: ReviewRecord[]; __seq?: number };
g.__insights ??= [];
g.__reviews ??= [];
g.__seq ??= 1;

export async function saveInsight(rec: Omit<InsightRecord, "id" | "created_at">): Promise<InsightRecord> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from("ai_insights").insert(rec).select().single();
    if (!error && data) return data as InsightRecord;
    console.error("saveInsight:", error?.message);
  }
  const full: InsightRecord = { ...rec, id: g.__seq!++, created_at: new Date().toISOString() };
  g.__insights!.unshift(full);
  return full;
}

export async function latestInsight(studentId: string): Promise<InsightRecord | null> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from("ai_insights").select("*").eq("student_id", studentId).order("created_at", { ascending: false }).limit(1);
    if (!error) return (data?.[0] as InsightRecord) ?? null;
  }
  return g.__insights!.find((i) => i.student_id === studentId) ?? null;
}

export async function listInsights(limit = 100): Promise<InsightRecord[]> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from("ai_insights").select("*").order("created_at", { ascending: false }).limit(limit);
    if (!error) return (data ?? []) as InsightRecord[];
  }
  return g.__insights!.slice(0, limit);
}

export async function saveReview(rec: Omit<ReviewRecord, "id" | "created_at">): Promise<ReviewRecord> {
  const sb = getSupabase();
  if (sb) {
    const { data, error } = await sb.from("recommendation_reviews").insert(rec).select().single();
    if (!error && data) return data as ReviewRecord;
    console.error("saveReview:", error?.message);
  }
  const full: ReviewRecord = { ...rec, id: g.__seq!++, created_at: new Date().toISOString() };
  g.__reviews!.unshift(full);
  return full;
}

export async function listReviews(studentId?: string): Promise<ReviewRecord[]> {
  const sb = getSupabase();
  if (sb) {
    let q = sb.from("recommendation_reviews").select("*").order("created_at", { ascending: false }).limit(200);
    if (studentId) q = q.eq("student_id", studentId);
    const { data, error } = await q;
    if (!error) return (data ?? []) as ReviewRecord[];
  }
  return g.__reviews!.filter((r) => !studentId || r.student_id === studentId);
}
