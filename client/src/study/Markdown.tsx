import ReactMarkdown from "react-markdown"
import rehypeHighlight from "rehype-highlight"
import remarkBreaks from "remark-breaks"
import remarkGfm from "remark-gfm"

const remarkPlugins = [remarkGfm, remarkBreaks]
const rehypePlugins = [rehypeHighlight]

/**
 * Card text written in GitHub-flavoured Markdown. A single line break stays a
 * break, and fenced code blocks that name a known language are highlighted.
 * Raw HTML in the text is not rendered.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
