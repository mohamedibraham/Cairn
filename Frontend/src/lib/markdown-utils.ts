const CODE_SPLIT = /(```[\s\S]*?```|`[^`\n]+`)/g;


export function stripInlineMath(t: string): string {
  return t.replace(/\$([^$\s](?:[^$\n]{0,78}[^$\s])?)\$/g, "$1");
}


export function prepareMarkdown(text: string): string {
  return text
    .split(CODE_SPLIT)
    .map((part, i) => {
      if (i % 2 === 1) return part; // code
      return stripInlineMath(part).replace(/\[(\d{1,3})\](?!\()/g, "[\\[$1\\]](cite:$1)");
    })
    .join("");
}
