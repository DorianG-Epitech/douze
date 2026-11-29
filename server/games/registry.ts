import type { Engine } from "../engine";
import { angleEngine } from "./angle";
import { carteEngine } from "./carte";
import { chaineEngine } from "./chaine";
import { contreEngine } from "./contre";
import { frequenceEngine } from "./frequence";
import { incompatEngine } from "./incompatibles";
import { intrusEngine } from "./intrus";
import { memoireEngine } from "./memoire";
import { museeEngine } from "./musee";
import { paradoxeEngine } from "./paradoxe";
import { signalEngine } from "./signal";
import { temoinEngine } from "./temoin";

export const ENGINES: Engine[] = [
  signalEngine,
  angleEngine,
  frequenceEngine,
  paradoxeEngine,
  temoinEngine,
  incompatEngine,
  museeEngine,
  chaineEngine,
  intrusEngine,
  memoireEngine,
  contreEngine,
  carteEngine,
];

export function engineFor(id: string): Engine | undefined {
  return ENGINES.find((engine) => engine.id === id);
}
