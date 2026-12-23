import type { ChatMessage } from "@/lib/types";

type SearchPart = Extract<
  ChatMessage["parts"][number],
  { type: "tool-perplexity_search" }
>;

export function WebSearch({ part }: { part: SearchPart }) {
  if (part.state === "output-error" || part.state === "output-denied") {
    return <span>Web search unavailable</span>;
  }
  if (part.state !== "output-available") {
    return <span>Searching the web…</span>;
  }
  if ("error" in part.output) {
    return <span>Web search unavailable</span>;
  }

  const sources = part.output.results.filter(({ url }) => {
    const link = URL.parse(url);
    return link?.protocol === "https:" || link?.protocol === "http:";
  });

  if (!sources.length) {
    return <span>No web sources found</span>;
  }

  return (
    <details className="min-w-0">
      <summary className="cursor-pointer hover:text-foreground">
        {sources.length} web {sources.length === 1 ? "source" : "sources"}
      </summary>
      <ul className="mt-2 space-y-1">
        {sources.map(({ title, url }) => (
          <li key={url}>
            <a
              className="wrap-anywhere underline underline-offset-2 hover:text-foreground"
              href={url}
              rel="noopener noreferrer"
              target="_blank"
            >
              {title || url}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
