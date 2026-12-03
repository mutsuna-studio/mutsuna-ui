/** Index top-level Markdown sections without treating fenced examples as headings. */
export function markdownSections(markdown) {
  const sections = new Map();
  let current;
  let fence;
  for (const line of markdown.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (marker && marker[1][0] === fence[0] && marker[1].length >= fence.length && !marker[2].trim()) {
        fence = undefined;
      }
    } else if (marker) {
      fence = marker[1];
    } else {
      const heading = line.match(/^ {0,3}#{1,2}[ \t]+(.+)$/);
      if (heading) {
        current = heading[1].replace(/[ \t]+#+[ \t]*$/, "").trim();
        sections.set(current, []);
      }
    }
    if (current) sections.get(current).push(line);
  }
  return sections;
}
