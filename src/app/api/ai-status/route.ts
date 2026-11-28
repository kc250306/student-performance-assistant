import { NextResponse } from "next/server";
import { aiStatus } from "@/lib/ai/claude";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  return NextResponse.json(await aiStatus());
}
