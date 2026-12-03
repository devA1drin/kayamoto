"use client";
import { getSupabase } from "./supabase";
import type { TrackId } from "@/content/types";

export interface RoomMember { name: string; is_host: boolean; is_me: boolean; submitted: boolean }
export interface RoomView {
  code: string; title: string; track: TrackId; question_ids: string[]; seed: number; duration_sec: number;
  status: "open" | "running" | "closed"; starts_at: string | null; ends_at: string | null; is_host: boolean;
  members: RoomMember[];
  mine: { attempt_id: string | null; correct: number | null; total: number | null; submitted: boolean } | null;
  combined: { members: number; submitted: number; correct: number; total: number; average_pct: number } | null;
}
export const ROOM_CODE = /^[A-HJ-NP-Z2-9]{6}$/;
export const normalizeCode = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

/** Only allowlisted, human-written messages reach the page. */
const KNOWN = ["Sign in first", "Close an older room before opening another", "Choose a respectful room title (3–40 characters)", "Invalid question list", "No room with that code", "This room has already started", "This room is full (30 members)", "Join this room with its code first", "Only the host can start an open room", "The room has not started", "The room time is over", "Invalid score", "The host can close the room after its time is over", "The host cannot leave a started room", "You cannot leave after the room has started"];
export function roomError(e: unknown): string {
  const m = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : "";
  return KNOWN.find((k) => m.includes(k)) ?? "The study-room service is not reachable right now. Please try again.";
}
async function call<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const client = getSupabase(); if (!client) throw new Error("Sign in first");
  const { data, error } = await client.rpc(fn, args);
  if (error) throw new Error(roomError(error));
  return data as T;
}
export const createRoom = (title: string, track: TrackId, questionIds: string[], seed: number, durationSec: number) =>
  call<RoomView>("create_study_room", { p_title: title, p_track: track, p_question_ids: questionIds, p_seed: seed, p_duration_sec: durationSec });
export const joinRoom = (code: string) => call<RoomView>("join_study_room", { p_code: code });
export const getRoom = (code: string) => call<RoomView>("get_study_room", { p_code: code });
export const startRoom = (code: string) => call<RoomView>("start_study_room", { p_code: code });
export const submitRoom = (code: string, attemptId: string, correct: number, total: number) => call<RoomView>("submit_study_room", { p_code: code, p_attempt_id: attemptId, p_correct: correct, p_total: total });
export const closeRoom = (code: string) => call<RoomView>("close_study_room", { p_code: code });
export const leaveRoom = (code: string) => call<boolean>("leave_study_room", { p_code: code });
export async function myRooms(): Promise<{ code: string; title: string; status: string; track: string; created_at: string }[]> {
  const client = getSupabase(); if (!client) return [];
  const { data, error } = await client.from("study_rooms").select("code,title,status,track,created_at").order("created_at", { ascending: false }).limit(20);
  if (error) throw new Error(roomError(error));
  return data ?? [];
}
