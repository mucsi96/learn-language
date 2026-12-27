// Reads a PDF the way assistive technology does: by the roles of its structure.
import { getDocument } from "pdfjs-dist";

// pdf.js writes a file's identifier with this standard method, which Node has only from version 25 on.
if (!("toHex" in Uint8Array.prototype)) {
  Object.defineProperty(Uint8Array.prototype, "toHex", {
    value(this: Uint8Array): string {
      return Buffer.from(this).toString("hex");
    },
  });
}

/** A paragraph and where it is on the page, in points from the page's top left corner. */
export type PdfParagraph = { text: string; left: number; right: number; top: number };

/** A table's cell: its lines of text, none when it is empty. */
export type PdfCell = string[];

export type PdfPage = {
  /** In points, 72 to the inch. */
  width: number;
  height: number;
  paragraphs: PdfParagraph[];
  /** The column headings of the page's table. */
  headings: PdfCell[];
  /** The rows of the page's table below its headings. */
  rows: PdfCell[][];
  /** All text on the page, also any outside its structure. */
  text: string;
};

type Page = Awaited<ReturnType<Awaited<ReturnType<typeof getDocument>["promise"]>["getPage"]>>;
type StructureNode = Awaited<ReturnType<Page["getStructTree"]>>;

/** One line of text on a page, from its baseline's start to its end. */
type Line = { text: string; left: number; right: number; baseline: number; height: number };

/** Every page of the PDF file `bytes`. */
export async function readPdf(bytes: Uint8Array): Promise<PdfPage[]> {
  // pdf.js takes the array's memory over, so it gets a copy.
  const loading = getDocument({ data: new Uint8Array(bytes), verbosity: 0 });
  try {
    const document = await loading.promise;
    const pages: PdfPage[] = [];
    for (let number = 1; number <= document.numPages; number++) {
      pages.push(await readPage(await document.getPage(number)));
    }
    return pages;
  } finally {
    await loading.destroy();
  }
}

async function readPage(page: Page): Promise<PdfPage> {
  const { width, height } = page.getViewport({ scale: 1 });
  const { lines, text } = await readText(page);
  const structure = await page.getStructTree();
  const linesOf = (node: StructureNode): Line[] =>
    contentIds(node).flatMap((id) => {
      const line = lines.get(id);
      return line === undefined ? [] : [line];
    });
  const cellsOf = (row: StructureNode, role: "TH" | "TD"): PdfCell[] =>
    withRole(row, role).map((cell) => linesOf(cell).map((line) => line.text));
  const tableRows = withRole(structure, "TR");
  return {
    width,
    height,
    paragraphs: withRole(structure, "P").flatMap(linesOf).map((line) => ({
      text: line.text,
      left: line.left,
      right: line.right,
      top: height - line.baseline - line.height,
    })),
    headings: tableRows.flatMap((row) => cellsOf(row, "TH")),
    rows: tableRows.map((row) => cellsOf(row, "TD")).filter((cells) => cells.length > 0),
    text,
  };
}

/** The page's lines by the identifier its structure refers to them with, and all its text. */
async function readText(page: Page): Promise<{ lines: Map<string, Line>; text: string }> {
  const { items } = await page.getTextContent({ includeMarkedContent: true });
  const lines = new Map<string, Line>();
  const texts: string[] = [];
  const open: (string | undefined)[] = [];
  for (const item of items) {
    if ("str" in item) {
      texts.push(item.str);
      const id = open.at(-1);
      // Between two cells pdf.js adds a space of its own, at the start of the second one's line.
      if (id === undefined || (item.str.trim() === "" && !lines.has(id))) continue;
      const [, , , , left, baseline] = item.transform as number[];
      const line = lines.get(id) ?? { text: "", left, right: left, baseline, height: item.height };
      lines.set(id, { ...line, text: line.text + item.str, right: left + item.width });
    } else if (item.type === "endMarkedContent") {
      open.pop();
    } else {
      open.push(item.id);
    }
  }
  return { lines, text: texts.join(" ") };
}

/** The outermost nodes with the role `role` in `node`, in reading order. */
function withRole(node: StructureNode, role: string): StructureNode[] {
  if (node.role === role) return [node];
  return node.children.flatMap((child) => ("role" in child ? withRole(child, role) : []));
}

/** The identifiers of the content in `node`, in reading order. */
function contentIds(node: StructureNode): string[] {
  return node.children.flatMap((child) => ("role" in child ? contentIds(child) : [child.id]));
}
