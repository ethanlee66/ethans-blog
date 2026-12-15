export interface SyntaxToken {
  type: "plain" | "keyword" | "string" | "number" | "comment" | "fn" | "type";
  value: string;
}

const KEYWORDS = new Set([
  "import",
  "export",
  "default",
  "from",
  "const",
  "let",
  "var",
  "function",
  "async",
  "await",
  "return",
  "if",
  "else",
  "for",
  "while",
  "switch",
  "case",
  "break",
  "continue",
  "new",
  "type",
  "interface",
  "satisfies",
  "extends",
  "implements",
  "true",
  "false",
  "null",
  "undefined",
  "try",
  "catch",
  "throw",
  "typeof",
  "keyof",
  "readonly",
  "as",
  "in",
  "of",
]);

const TOKEN_RE =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(\d+(?:\.\d+)?(?:ms|px|rem|s|%)?)\b|\b([A-Z][A-Za-z0-9_]*)\b|\b([a-z_$][A-Za-z0-9_$]*)(?=\s*\()|\b([a-z_$][A-Za-z0-9_$]*)\b/g;

export function tokenizeCodeLine(line: string, lang: string): SyntaxToken[] {
  const normalizedLang = lang.toLowerCase();
  const isShell = normalizedLang === "bash" || normalizedLang === "sh" || normalizedLang === "zsh";
  const tokens: SyntaxToken[] = [];
  let lastIndex = 0;

  for (const match of line.matchAll(TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > lastIndex) {
      tokens.push({ type: "plain", value: line.slice(lastIndex, index) });
    }

    const [full, comment, str, num, typeName, fnName, ident] = match;

    if (comment) {
      if (comment.startsWith("#") && !isShell && normalizedLang !== "yaml") {
        tokens.push({ type: "plain", value: full });
      } else {
        tokens.push({ type: "comment", value: full });
      }
    } else if (str) {
      tokens.push({ type: "string", value: full });
    } else if (num) {
      tokens.push({ type: "number", value: full });
    } else if (typeName) {
      tokens.push({ type: "type", value: full });
    } else if (fnName) {
      tokens.push({ type: KEYWORDS.has(fnName) ? "keyword" : "fn", value: full });
    } else if (ident) {
      tokens.push({ type: KEYWORDS.has(ident) ? "keyword" : "plain", value: full });
    } else {
      tokens.push({ type: "plain", value: full });
    }

    lastIndex = index + full.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: "plain", value: line.slice(lastIndex) });
  }

  return tokens.length > 0 ? tokens : [{ type: "plain", value: " " }];
}
