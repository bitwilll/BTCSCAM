// The parts of the chat that both the server and the visitor's browser need. Kept apart
// from src/lib/chat.ts, which is server-only.

export const CHAT_MAX_LENGTH = 2000;

export type ChatLine = { id: string; fromStaff: boolean; body: string; at: string };

export type ChatThread = {
  /** "none": this browser or account has no conversation. */
  status: "none" | "open" | "closed";
  messages: ChatLine[];
};

export const NO_THREAD: ChatThread = { status: "none", messages: [] };
