// PDF files to store, written by hand.

/** The red, green and blue of each colour a text can be printed in. */
const inks = { black: "0 0 0", red: "1 0 0", blue: "0 0 1" };

/** A line of text in Helvetica, from the start of its baseline, in points from the page's top left corner. */
export type PdfText = { text: string; x: number; y: number; size?: number; color?: keyof typeof inks };

/** A4 in portrait, in points. */
const a4 = { width: 595, height: 842 };

/** A PDF file of A4 pages, each with its texts. */
export function makePdf(pages: PdfText[][]): Buffer {
  // Objects 1 to 3 are the catalog, the page tree and the font; then each page is followed by its content.
  const pageId = (index: number) => 4 + 2 * index;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, index) => `${pageId(index)} 0 R`).join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    ...pages.flatMap((texts, index) => {
      const content = texts.map(showText).join("\n");
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${a4.width} ${a4.height}]` +
          ` /Resources << /Font << /F1 3 0 R >> >> /Contents ${pageId(index) + 1} 0 R >>`,
        `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
      ];
    }),
  ];

  let file = "%PDF-1.7\n";
  const offsets = objects.map((object, index) => {
    const offset = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const entries = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  const size = objects.length + 1;
  file +=
    `xref\n0 ${size}\n0000000000 65535 f \n${entries}` +
    `trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${file.length}\n%%EOF\n`;
  // One byte per character, as the offsets count them. Umlauts have the same code in WinAnsiEncoding.
  return Buffer.from(file, "latin1");
}

/** The instructions that print a text. A PDF measures from the bottom of the page. */
function showText({ text, x, y, size = 11, color = "black" }: PdfText): string {
  const escaped = text.replace(/[\\()]/g, "\\$&");
  return `BT ${inks[color]} rg /F1 ${size} Tf ${x} ${a4.height - y} Td (${escaped}) Tj ET`;
}

/** A PDF of these pages, each with one text or with several below each other. */
export const pdfSaying = (...pages: (string | string[])[]) =>
  makePdf(pages.map((texts) => [texts].flat().map((text, line) => ({ text, x: 60, y: 100 + 30 * line }))));

/** The words of page 9 of the textbook with their examples beside them, in two groups of different colours. */
const wordsOfPage9: PdfText[] = [
  ...entries("red", 79, [
    ["aber", "Ab morgen muss ich arbeiten."],
    ["abfahren", "Wir fahren um zwölf Uhr ab."],
    ["", "Wann fährt der Zug ab?"],
    ["die Abfahrt", "Vor der Abfahrt rufe ich an."],
  ]),
  ...entries("blue", 200, [
    ["der Absender", "Auf dem Brief steht kein Absender."],
    ["Achtung", "Die Ampel ist rot. Achtung!"],
    ["die Adresse", "Können Sie mir seine Adresse sagen?"],
  ]),
];

/** Lines of a word list from `top` down, each with a word, unless it is empty, and an example. */
function entries(color: PdfText["color"], top: number, lines: [word: string, example: string][]): PdfText[] {
  return lines.flatMap(([word, example], line) => {
    const y = top + 21 * line;
    const texts = [
      { text: word, x: 60, y, color },
      { text: example, x: 220, y, color },
    ];
    return texts.filter(({ text }) => text !== "");
  });
}

/**
 * A textbook of this many pages: page N ends with "Seite N", page 9 also has words and their examples side by side,
 * those from "aber" to "Vor der Abfahrt rufe ich an." in red and those from "der Absender" on in blue, and the last
 * page has no text.
 */
export function textbook(pageCount: number): Buffer {
  const pages = Array.from({ length: pageCount }, (_, index): PdfText[] => {
    const number = index + 1;
    if (number === pageCount) return [];
    return [...(number === 9 ? wordsOfPage9 : []), { text: `Seite ${number}`, x: 280, y: 800 }];
  });
  return makePdf(pages);
}
