"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const pdfText_1 = require("../editor/pdfText");
function pdf(pageContent) {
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
    return Buffer.from(`${body}xref\n0 6\n0000000000 65535 f \n${entries}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${body.length}\n%%EOF`);
}
(0, node_test_1.test)("extracts text per page", async () => {
    const text = await (0, pdfText_1.extractPdfText)(pdf("BT /F1 18 Tf 40 700 Td (Hello PDF) Tj ET"));
    strict_1.default.equal(text, "[Page 1]\nHello PDF");
});
(0, node_test_1.test)("explains PDFs without text", async () => {
    await strict_1.default.rejects((0, pdfText_1.extractPdfText)(pdf("")), /no selectable text/);
});
(0, node_test_1.test)("rejects files that are not PDFs", async () => {
    await strict_1.default.rejects((0, pdfText_1.extractPdfText)(Buffer.from("nope")), /PDF/i);
});
//# sourceMappingURL=pdfText.test.js.map