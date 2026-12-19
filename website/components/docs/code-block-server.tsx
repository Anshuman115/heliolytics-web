import type { HTMLAttributes } from "react";
import { type CodeLanguage, highlightCode } from "@/components/docs/code-highlight";

export type CodeBlockContentProps = HTMLAttributes<HTMLDivElement> & {
  language?: CodeLanguage;
  children: string;
  syntaxHighlighting?: boolean;
};

export const CodeBlockContent = async ({
  children,
  language,
  syntaxHighlighting = true,
  ...props
}: CodeBlockContentProps) => {
  if (!syntaxHighlighting) {
    return (
      <div {...props}>
        <pre>
          <code>{children}</code>
        </pre>
      </div>
    );
  }

  return (
    <div
      dangerouslySetInnerHTML={{ __html: await highlightCode(children, language) }}
      {...props}
    />
  );
};
