// What the Dunder Club page and its server functions share (src/server/club.server.ts).

export type Mailing = {
  id: string;
  subject: string;
  body: string;
  /** 'draft', then 'sending' once the first batch goes, then 'sent'. */
  status: string;
  created_at: number;
  updated_at: number;
  sent_at: number | null;
  /** How many members it has reached. */
  delivered: number;
};

export type ClubMember = { id: string; email: string; source: string; joined: number };

export type ClubData = {
  /** False when the database has no club tables yet: the site Worker makes them on its first API request. */
  ready: boolean;
  counts: { members: number; pending: number; week: number };
  members: ClubMember[];
  mailings: Mailing[];
  setup: { from: string; postal: string; hasKey: boolean; testTo: string };
};

export type SendResult = { sent: number; remaining: number; error: string };
