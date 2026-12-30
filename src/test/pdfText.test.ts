import assert from "node:assert/strict";
import { test } from "node:test";
import { extractPdfText } from "../editor/pdfText";

function pdf(pageContent: string): Uint8Array {
  const objects = [
    "<</Type/Catalog/Pages 2 0 R>>",
    "<</Type/Pages/Kids[3 0 R]/Count 1>>",
    "<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>",
    `<</Length ${pageContent.length}>>stream\n${pageContent}\nendstream`,
    "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = body.length;
    body += `${i + 1} 0 obj${object}endobj\n`;
    return offset;
  });
  const entries = offsets.map(offset => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  return Buffer.from(
    `${body}xref\n0 6\n0000000000 65535 f \n${entries}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${body.length}\n%%EOF`
  );
}

test("extracts text per page", async () => {
  const text = await extractPdfText(pdf("BT /F1 18 Tf 40 700 Td (Hello PDF) Tj ET"));
  assert.equal(text, "[Page 1]\nHello PDF");
});

test("explains PDFs without text", async () => {
  await assert.rejects(extractPdfText(pdf("")), /no selectable text/);
});

test("rejects files that are not PDFs", async () => {
  await assert.rejects(extractPdfText(Buffer.from("nope")), /PDF/i);
});
