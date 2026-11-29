import type { VoteState } from "../lib/protocol";

export function voteSnapshot(
  votes: Record<string, string>,
  eligible: string[],
  connected: Set<string>,
  options: { id: string; label: string; detail?: string }[],
  myId: string,
  canVote: boolean,
): VoteState {
  const live = eligible.filter((id) => connected.has(id));
  return {
    options,
    myVote: votes[myId] ?? null,
    cast: live.filter((id) => votes[id]).length,
    needed: live.length,
    canVote: canVote && live.includes(myId),
  };
}

export function voteOutcome(
  votes: Record<string, string>,
  eligible: string[],
  connected: Set<string>,
): { done: boolean; tie: boolean; winner: string | null } {
  const live = eligible.filter((id) => connected.has(id));
  if (live.length === 0 || !live.every((id) => votes[id])) {
    return { done: false, tie: false, winner: null };
  }
  const counts = new Map<string, number>();
  for (const id of live) counts.set(votes[id]!, (counts.get(votes[id]!) ?? 0) + 1);
  let top = 0;
  const winners: string[] = [];
  for (const [key, n] of counts) {
    if (n > top) {
      top = n;
      winners.length = 0;
      winners.push(key);
    } else if (n === top) winners.push(key);
  }
  if (winners.length !== 1) return { done: true, tie: true, winner: null };
  return { done: true, tie: false, winner: winners[0]! };
}
