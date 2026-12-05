import type { AiContext } from "@/ai/core/context";
import type { RuleSet } from "@/ai/rules/engine";
import type { Signal, Situation } from "@/ai/types";

export type ToolContext = {
  ai: AiContext;
  rules: RuleSet;
  situation: Situation;
};

/**
 * OUTIL : une vérification ciblée, rapide, testable. Il OBSERVE et renvoie des
 * signaux ; il ne juge pas (c'est le rôle des règles) et n'écrit rien.
 */
export type Tool = {
  name: string;
  /** Libellé affiché pendant l'enquête ("Vérification du domaine…") */
  label: string;
  appliesTo(situation: Situation): boolean;
  run(ctx: ToolContext): Promise<Signal[]>;
};
