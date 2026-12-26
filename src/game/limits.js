// Limits shared by the page AND the server, kept in one file so they can't
// drift apart (e.g. the page allowing 30,000 characters but the server cutting at 12,000).
// 30,000 characters is roughly 10–12 pages of notes: enough for a lecture,
// small enough that the free AI tier answers quickly.
export const MAX_NOTES = 30_000;
export const MIN_NOTES = 80;
