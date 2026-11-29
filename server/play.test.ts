import assert from "node:assert/strict";
import test from "node:test";
import type { Action, GameView, RoomView } from "../lib/protocol";
import { SIGNAL_SYMBOLS } from "../lib/symbols";
import { buildCarte } from "./games/carte";
import { knownOrder } from "./games/chaine";
import { buildIncompat } from "./games/incompatibles";
import { buildIntrus } from "./games/intrus";
import { memoryKey } from "./games/memoire";
import { RULES, traitsOf } from "./games/paradoxe";
import { buildTemoin } from "./games/temoin";
import { act, chat, createTable, exportJournal, hydrateJournal, joinTable, see, startGame, testingEvict, testingIds, testingSeed } from "./rooms";

type Seat = { code: string; playerId: string; token: string };

function table(gameId: string, names: string[], seed: number): Seat[] {
  const host = createTable(gameId, names[0]!, { seed });
  assert.equal(host.ok, true);
  if (!host.ok) throw new Error("create");
  const seats: Seat[] = [host];
  for (const name of names.slice(1)) {
    const joined = joinTable(host.code, name);
    assert.equal(joined.ok, true, joined.ok ? "" : joined.error);
    if (joined.ok) seats.push(joined);
  }
  const error = startGame(host.code, host.playerId);
  assert.equal(error, null, error ?? "");
  return seats;
}

function view(seat: Seat): RoomView {
  const seen = see(seat.code, seat.playerId);
  assert.ok(seen);
  return seen!;
}

function game<T extends GameView>(seat: Seat): T {
  return view(seat).game as T;
}

function doAct(seat: Seat, action: Action) {
  const error = act(seat.code, seat.playerId, action);
  assert.equal(error, null, `${action.type}: ${error}`);
}

function descriptionFor(rule: string) {
  if (rule === "exact-4") return "xylophone quasi kitch zéphyr";
  if (rule === "comme") return "comme xylophone quasi kitch";
  if (rule === "question") return "Quelque xylophone quasi kitch ?";
  if (rule === "initial") return "quelque xylophone quasi kitch";
  return "xylophone quasi kitch zéphyr";
}

test("Signal Perdu garde cinq symboles et fait tourner le lexique", () => {
  const seats = table("signal-perdu", ["Ada", "Bao"], 11);
  const before = game<GameView & { kind: "signal-perdu" }>(seats[0]!);
  assert.ok(before.lexicon.length >= 8);
  assert.equal(before.role, "emetteur");
  assert.equal(chat(seats[0]!.code, seats[0]!.playerId, "le phare"), "L’émetteur ne parle pas. Cinq symboles, et rien d’autre.");
  doAct(seats[0]!, { type: "set-sequence", symbols: SIGNAL_SYMBOLS.slice(0, 5) });
  doAct(seats[0]!, { type: "send-signal" });
  const secret = game<GameView & { kind: "signal-perdu" }>(seats[0]!).secret!.text;
  const options = game<GameView & { kind: "signal-perdu" }>(seats[1]!).options!;
  doAct(seats[1]!, { type: "vote", optionId: options.find((option) => option.text === secret)!.id });
  assert.equal(game<GameView & { kind: "signal-perdu" }>(seats[1]!).result?.success, true);
  const lexicon = JSON.stringify(before.lexicon);
  doAct(seats[0]!, { type: "next-round" });
  const next = game<GameView & { kind: "signal-perdu" }>(seats[1]!);
  assert.equal(next.role, "emetteur");
  assert.notEqual(JSON.stringify(next.lexicon), lexicon);
  assert.ok(next.shifted.length > 0);
});

test("Angle Mort : une caractéristique chacun, une contrainte chacun", () => {
  const seats = table("angle-mort", ["Ada", "Bao", "Cléa"], 21);
  const known = new Map<string, string>();
  for (const seat of seats) {
    const board = game<GameView & { kind: "angle-mort" }>(seat);
    assert.ok(board.mine);
    known.set(board.mine!.attribute, board.mine!.value);
    assert.equal(chat(seat.code, seat.playerId, board.mine!.value), "Pas de salon : seule votre description contrainte circule.");
    doAct(seat, { type: "describe", text: descriptionFor(board.mine!.rule) });
  }
  for (const seat of seats) {
    const board = game<GameView & { kind: "angle-mort" }>(seat);
    for (const field of board.fields) {
      if (!field.mine) doAct(seat, { type: "set-field", field: field.id, value: known.get(field.id)! });
    }
  }
  doAct(seats[0]!, { type: "submit" });
  assert.equal(game<GameView & { kind: "angle-mort" }>(seats[1]!).result?.success, true);
});

test("Fréquence Fantôme fait deviner une notion", () => {
  const seats = table("frequence-fantome", ["Ada", "Bao", "Cléa"], 31);
  doAct(seats[0]!, { type: "set-sequence", symbols: ["silence", "court", "long", "rafale"] });
  doAct(seats[0]!, { type: "send-signal" });
  const secret = game<GameView & { kind: "frequence-fantome" }>(seats[0]!).secret!.text;
  for (const seat of seats.slice(1)) {
    const hit = game<GameView & { kind: "frequence-fantome" }>(seat).options!.find((option) => option.text === secret)!;
    doAct(seat, { type: "vote", optionId: hit.id });
  }
  assert.equal(game<GameView & { kind: "frequence-fantome" }>(seats[2]!).result?.success, true);
});

test("Paradoxe juge des combinaisons de trois éléments", () => {
  const seats = table("paradoxe", ["Ada", "Bao", "Cléa"], 41);
  const board = game<GameView & { kind: "paradoxe" }>(seats[0]!);
  const names = board.examples[0]!.text.split(" + ");
  assert.equal(names.length, 3);
  let rules = RULES.filter((rule) => board.examples.every((item) => {
    const trio = item.text.split(" + ").map((name) => traitsOf(name)!);
    return rule.test(trio) === item.fits;
  }));
  const pool = board.elements.map((item) => item.id);
  let guard = 0;
  while (rules.length > 1 && guard++ < 8) {
    const ids = [pool[guard]!, pool[guard + 3]!, pool[guard + 6]!];
    doAct(seats[1]!, { type: "try-combo", ids });
    const experiment = game<GameView & { kind: "paradoxe" }>(seats[0]!).experiments.at(-1)!;
    const trio = experiment.text.split(" + ").map((name) => traitsOf(name)!);
    rules = rules.filter((rule) => rule.test(trio) === experiment.fits);
  }
  assert.equal(rules.length, 1);
  while (game<GameView & { kind: "paradoxe" }>(seats[0]!).experiments.length < 3) {
    const n = game<GameView & { kind: "paradoxe" }>(seats[0]!).experiments.length;
    doAct(seats[0]!, { type: "try-combo", ids: [pool[n]!, pool[n + 4]!, pool[n + 8]!] });
  }
  doAct(seats[0]!, { type: "to-test" });
  const hidden = JSON.stringify(view(seats[2]!));
  assert.equal(hidden.includes(rules[0]!.text), false);
  for (const item of game<GameView & { kind: "paradoxe" }>(seats[0]!).tests!) {
    const trio = item.text.split(" + ").map((name) => traitsOf(name)!);
    doAct(seats[0]!, { type: "mark", testId: item.id, fits: rules[0]!.test(trio) });
  }
  doAct(seats[0]!, { type: "submit" });
  const end = game<GameView & { kind: "paradoxe" }>(seats[1]!);
  assert.equal(end.result?.correct, 6);
  assert.equal(end.result?.rule, rules[0]!.text);
});

test("Le Dernier Témoin reconstruit l’incident", () => {
  const seats = table("dernier-temoin", ["Ada", "Bao", "Cléa"], 51);
  const ids = testingIds(seats[0]!.code);
  const puzzle = buildTemoin(ids, testingSeed(seats[0]!.code));
  const leaked = game<GameView & { kind: "dernier-temoin" }>(seats[1]!).clues.join(" | ");
  for (const clue of puzzle.hands[ids[0]!] ?? []) {
    if (!(puzzle.hands[ids[1]!] ?? []).some((other) => other.text === clue.text)) assert.equal(leaked.includes(clue.text), false);
  }
  const people = game<GameView & { kind: "dernier-temoin" }>(seats[0]!).people;
  const categories = game<GameView & { kind: "dernier-temoin" }>(seats[0]!).categories;
  categories.forEach((category, attr) => {
    people.forEach((person, index) => {
      const valueIndex = [puzzle.sol.lieu, puzzle.sol.moment, puzzle.sol.objet][attr]![index]!;
      doAct(seats[0]!, { type: "cycle", category: category.id, row: person.id, value: category.values[valueIndex]!.id });
      doAct(seats[0]!, { type: "cycle", category: category.id, row: person.id, value: category.values[valueIndex]!.id });
    });
  });
  doAct(seats[0]!, { type: "submit" });
  const end = game<GameView & { kind: "dernier-temoin" }>(seats[2]!);
  assert.equal(end.result?.success, true);
  assert.match(end.result?.outcome ?? "", /dernière personne/);
});

test("Incompatibles, l’Intrus et la carte se résolvent avec la donne vérifiée", () => {
  const incompat = table("incompatibles", ["Ada", "Bao", "Cléa"], 61);
  const ipuzzle = buildIncompat(testingIds(incompat[0]!.code), testingSeed(incompat[0]!.code) + 13);
  for (const [field, value] of Object.entries(ipuzzle.sol)) doAct(incompat[0]!, { type: "set-field", field, value });
  doAct(incompat[0]!, { type: "submit" });
  assert.equal(game<GameView & { kind: "incompatibles" }>(incompat[1]!).result?.success, true);

  const intrus = table("intrus-logique", ["Ada", "Bao", "Cléa"], 71);
  const built = buildIntrus(testingIds(intrus[0]!.code), testingSeed(intrus[0]!.code) + 11);
  doAct(intrus[1]!, { type: "select-word", id: built.puzzle.answer });
  doAct(intrus[0]!, { type: "submit" });
  assert.equal(game<GameView & { kind: "intrus-logique" }>(intrus[2]!).result?.success, true);

  const carte = table("cartographie-mentale", ["Ada", "Bao"], 81);
  const cpuzzle = buildCarte(testingIds(carte[0]!.code), testingSeed(carte[0]!.code) + 13);
  for (let i = 0; i < 12; i++) {
    const cell = cpuzzle.pos[i]!;
    doAct(carte[0]!, { type: "place-landmark", r: Math.floor(cell / 4), c: cell % 4, landmarkId: cpuzzle.theme.spots[i]!.id });
  }
  doAct(carte[0]!, { type: "submit" });
  assert.equal(game<GameView & { kind: "cartographie-mentale" }>(carte[1]!).result?.success, true);
});

test("Le Musée, la Chaîne et Contre-Intuition suivent leur mécanique", () => {
  const musee = table("musee-invisible", ["Ada", "Bao", "Cléa"], 91);
  doAct(musee[0]!, { type: "museum-describe", text: "Un objet qui mesure le temps qui reste avant d’oublier quelqu’un.", intent: "un sablier intérieur" });
  doAct(musee[1]!, { type: "museum-add", imagined: "Compte-oubli", room: "Galerie nord", neighbor: "Une œuvre qui recueille les prénoms en train de s’effacer." });
  doAct(musee[2]!, { type: "museum-add", imagined: "Horloge douce", room: "Jardin", neighbor: "Un banc pour ceux qui reviennent trop tard." });
  doAct(musee[0]!, { type: "museum-judge", match: true });
  assert.equal(game<GameView & { kind: "musee-invisible" }>(musee[1]!).result?.success, true);

  const chaine = table("chaine-causale", ["Ada", "Bao", "Cléa"], 101);
  const situation = game<GameView & { kind: "chaine-causale" }>(chaine[0]!).situation;
  const order = knownOrder(situation)!.slice(0, 3);
  for (const seat of chaine) {
    const mine = game<GameView & { kind: "chaine-causale" }>(seat).mine!;
    doAct(seat, { type: "order-slot", slot: order.indexOf(mine) });
  }
  doAct(chaine[0]!, { type: "submit" });
  assert.equal(game<GameView & { kind: "chaine-causale" }>(chaine[2]!).result?.success, true);

  const contre = table("contre-intuition", ["Ada", "Bao", "Cléa"], 111);
  const choice = game<GameView & { kind: "contre-intuition" }>(contre[0]!).options[0]!.id;
  doAct(contre[0]!, { type: "set-proposal", text: "Je garde ce qui peut encore servir plus tard." });
  doAct(contre[0]!, { type: "secret-choice", optionId: choice });
  assert.equal(game<GameView & { kind: "contre-intuition" }>(contre[1]!).myChoice, null);
  doAct(contre[1]!, { type: "vote", optionId: choice });
  doAct(contre[2]!, { type: "vote", optionId: choice });
  assert.equal(game<GameView & { kind: "contre-intuition" }>(contre[1]!).result?.success, true);
});

test("le journal de l’hôte restaure la donne sans l’écrire en clair", () => {
  const seats = table("signal-perdu", ["Ada", "Bao"], 7);
  const host = game<GameView & { kind: "signal-perdu" }>(seats[0]!);
  const guest = game<GameView & { kind: "signal-perdu" }>(seats[1]!);
  const emitter = host.role === "emetteur" ? host : guest;
  const other = host.role === "emetteur" ? guest : host;
  assert.ok(emitter.secret?.text);
  assert.equal(other.secret, null);
  const raw = exportJournal(seats[0]!.code);
  assert.equal(raw.includes(emitter.secret!.text), false);
  testingEvict(seats[0]!.code);
  assert.equal(see(seats[0]!.code, seats[0]!.playerId), null);
  const restored = hydrateJournal(raw);
  assert.equal(restored.ok, true);
  const again = game<GameView & { kind: "signal-perdu" }>(seats[host.role === "emetteur" ? 0 : 1]!);
  assert.equal(again.secret?.text, emitter.secret!.text);
  assert.equal(game<GameView & { kind: "signal-perdu" }>(seats[host.role === "emetteur" ? 1 : 0]!).secret, null);
});

test("Mémoire Collective force les questions avant le quiz", () => {
  const seats = table("memoire-collective", ["Ada", "Bao", "Cléa"], 121);
  assert.equal(chat(seats[0]!.code, seats[0]!.playerId, "je raconte tout"), "L’histoire n’est pas finie : pas de salon.");
  for (let event = 0; event < 5; event++) for (const seat of seats) doAct(seat, { type: "memory-ready" });
  assert.equal(game<GameView & { kind: "memoire-collective" }>(seats[0]!).phase, "questions");
  const categories = new Set(seats.map((seat) => game<GameView & { kind: "memoire-collective" }>(seat).category));
  assert.equal(categories.size, 3);
  assert.equal(chat(seats[0]!.code, seats[0]!.playerId, "voici toute ma liste"), "Posez une question. Le salon n’accepte que les messages qui en contiennent une.");
  for (let i = 0; i < 3; i++) {
    doAct(seats[i % 3]!, { type: "ask", text: `Qui agit à l’étape ${i + 1} ?` });
    doAct(seats[(i + 1) % 3]!, { type: "reply", text: "Je ne retiens que ma catégorie." });
  }
  doAct(seats[0]!, { type: "to-test" });
  const title = game<GameView & { kind: "memoire-collective" }>(seats[0]!).title;
  for (const question of memoryKey(title)!) doAct(seats[0]!, { type: "quiz-answer", questionId: question.prompt, option: question.answer });
  doAct(seats[0]!, { type: "submit" });
  assert.equal(game<GameView & { kind: "memoire-collective" }>(seats[1]!).result?.correct, 4);
});
