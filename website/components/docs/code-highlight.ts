import {
  transformerNotationDiff,
  transformerNotationErrorLevel,
  transformerNotationFocus,
  transformerNotationHighlight,
  transformerNotationWordHighlight,
} from "@shikijs/transformers";
import bash from "@shikijs/langs/bash";
import dotenv from "@shikijs/langs/dotenv";
import json from "@shikijs/langs/json";
import yaml from "@shikijs/langs/yaml";
import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import { tokens } from "@/lib/theme/tokens";

export type CodeLanguage = "bash" | "dotenv" | "json" | "yaml";

const c = tokens.colors.on;

const heliolyticsTheme = {
  name: "heliolytics",
  type: "dark" as const,
  colors: { "editor.foreground": c.ink, "editor.background": c.card },
  settings: [
    { settings: { foreground: c.ink, background: c.card } },
    // `mut`, not `dim`: comments are small text on the page background, and `dim` misses 4.5:1 there.
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: c.mut } },
    { scope: ["string", "string.quoted"], settings: { foreground: c.ac } },
    { scope: ["constant.numeric", "constant.language", "constant.character.escape"], settings: { foreground: c.dg } },
    { scope: ["keyword", "storage", "support.function", "entity.name.function", "variable.parameter"], settings: { foreground: c.dg } },
    { scope: ["entity.name.tag", "support.type.property-name", "meta.property-name", "variable.other.env"], settings: { foreground: c.mut } },
    { scope: ["punctuation", "keyword.operator"], settings: { foreground: c.df } },
  ],
};

const highlighter = createHighlighterCore({
  themes: [heliolyticsTheme],
  langs: [bash, dotenv, json, yaml],
  engine: createJavaScriptRegexEngine(),
});

export async function highlightCode(code: string, language: CodeLanguage = "bash") {
  return (await highlighter).codeToHtml(code, {
    lang: language,
    theme: heliolyticsTheme.name,
    transformers: [
      transformerNotationDiff({ matchAlgorithm: "v3" }),
      transformerNotationHighlight({ matchAlgorithm: "v3" }),
      transformerNotationWordHighlight({ matchAlgorithm: "v3" }),
      transformerNotationFocus({ matchAlgorithm: "v3" }),
      transformerNotationErrorLevel({ matchAlgorithm: "v3" }),
      {
        // The code element scrolls sideways on narrow screens, so it must take focus to scroll by keyboard.
        code(node) {
          node.properties.tabindex = "0";
        },
      },
    ],
  });
}
