import type { Action, GameView } from "../lib/protocol";

export type Seat = { id: string; nickname: string; connected: boolean };

export type Ctx = {
  hostId: string;
  players: Seat[];
};

export type Projection = {
  game: GameView;
  chatEnabled: boolean;
  chatHint: string | null;
};

export type Engine = {
  id: string;
  min: number;
  max: number;
  create(playerIds: string[], seed: number): unknown;
  reduce(
    state: unknown,
    playerId: string,
    action: Action,
    ctx: Ctx,
    now: number,
  ): { state: unknown; error?: string };
  project(state: unknown, playerId: string, ctx: Ctx, now: number): Projection;
  nudge?(state: unknown, ctx: Ctx, now: number): unknown;
  reviewChat?(state: unknown, playerId: string, text: string): string | null;
};

export function nickname(ctx: Ctx, id: string): string {
  return ctx.players.find((p) => p.id === id)?.nickname ?? "Quelqu’un";
}

export function connectedIds(ctx: Ctx): Set<string> {
  return new Set(ctx.players.filter((p) => p.connected).map((p) => p.id));
}

export function canConfirm(ctx: Ctx, playerId: string): boolean {
  const host = ctx.players.find((p) => p.id === ctx.hostId);
  if (!host || !host.connected) return true;
  return playerId === ctx.hostId;
}

export function confirmError(ctx: Ctx, playerId: string): string | null {
  if (canConfirm(ctx, playerId)) return null;
  return "Seul l’hôte valide, pour éviter un clic de trop. L’hôte est marqué d’une étoile.";
}
