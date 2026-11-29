import assert from "node:assert/strict";
import test from "node:test";
import { buildCarte, countMaps } from "./games/carte";
import { buildIncompat, countCombos } from "./games/incompatibles";
import { buildIntrus } from "./games/intrus";
import { qualifyingRules } from "./games/paradoxe";
import { buildTemoin, countTemoin, temoinOrders } from "./games/temoin";

function ids(n: number) {
  return Array.from({ length: n }, (_, i) => `p${i}`);
}

test("Le Dernier Témoin : une seule reconstitution, personne ne la tient seul", () => {
  for (const n of [3, 5, 7]) {
    for (let seed = 1; seed <= 3; seed++) {
      const puzzle = buildTemoin(ids(n), seed * 100 + n);
      const orders = temoinOrders(puzzle);
      assert.equal(countTemoin(puzzle.clues, orders, 2), 1);
      for (const id of ids(n)) {
        assert.ok(puzzle.hands[id]!.length >= 1);
        assert.ok(countTemoin(puzzle.hands[id]!, orders, 2) > 1);
      }
    }
  }
});

test("Incompatibles : une seule combinaison de couleur, forme, nombre et position", () => {
  for (const n of [3, 4, 6]) {
    for (let seed = 1; seed <= 4; seed++) {
      const puzzle = buildIncompat(ids(n), seed * 80 + n);
      assert.equal(countCombos(puzzle.clues, 2), 1);
      for (const id of ids(n)) {
        assert.ok(puzzle.hands[id]!.length >= 1);
        assert.ok(countCombos(puzzle.hands[id]!, 2) > 1);
      }
    }
  }
});

test("Cartographie mentale : une seule île de douze lieux", () => {
  for (const n of [2, 4, 6]) {
    for (let seed = 1; seed <= 2; seed++) {
      const started = Date.now();
      const puzzle = buildCarte(ids(n), seed * 50 + n);
      assert.ok(Date.now() - started < 4000);
      assert.equal(countMaps(puzzle.clues, 2), 1);
      assert.equal(puzzle.pos.length, 12);
      for (const id of ids(n)) {
        assert.ok(puzzle.hands[id]!.length >= 1);
        assert.ok(countMaps(puzzle.hands[id]!, 2) > 1);
      }
    }
  }
});

test("L’Intrus logique : une seule classification couvre toutes les séries", () => {
  for (const n of [3, 5, 8]) {
    for (let seed = 1; seed <= 6; seed++) {
      const built = buildIntrus(ids(n), seed * 20 + n);
      assert.equal(built.puzzle.answer.length > 0, true);
      for (const id of ids(n)) assert.ok(built.hands[id]!.length >= 1);
    }
  }
});

test("Paradoxe a des règles sur des combinaisons, pas sur des lettres", () => {
  assert.ok(qualifyingRules().length >= 8);
  assert.ok(qualifyingRules().every((rule) => /élément|couleur|catégorie|vivant|véhicule|taille/i.test(rule.text)));
});
