import { formatUsd } from "./scenario";
import type { Referral } from "./referrals";

function escapePdfText(value: string) {
  return value.replace(/[\\()]/g, "\\$&");
}

const labels = {
  en: ["Sample pre-approval letter", "DEMO ONLY - NOT A CREDIT DECISION OR COMMITMENT", "Product scenario", "Borrower: Sample investor", "Reference", "Demo date", "Illustrative purchase price", "Illustrative loan amount", "This sample demonstrates the document flow using synthetic data.", "It has no lending, underwriting, or contractual effect."],
  es: ["Carta de preaprobación de ejemplo", "SOLO DEMOSTRACIÓN - SIN DECISIÓN NI COMPROMISO DE CRÉDITO", "Escenario de producto", "Prestatario: Inversor de ejemplo", "Referencia", "Fecha de demostración", "Precio de compra ilustrativo", "Monto ilustrativo del préstamo", "Este ejemplo muestra el flujo de documentos con datos ficticios.", "No tiene efectos crediticios, de evaluación ni contractuales."],
  pt: ["Carta de pré-aprovação de exemplo", "SOMENTE DEMONSTRAÇÃO - SEM DECISÃO OU COMPROMISSO DE CRÉDITO", "Cenário de produto", "Mutuário: Investidor de exemplo", "Referência", "Data da demonstração", "Preço de compra ilustrativo", "Valor ilustrativo do empréstimo", "Este exemplo demonstra o fluxo de documentos com dados fictícios.", "Não tem efeito de crédito, de análise ou contratual."],
} as const;

export function sampleLetter(reference: string, { scenario, submittedAt }: NonNullable<Referral["submission"]>, lang?: string | null) {
  const copy = labels[lang === "es" || lang === "pt" ? lang : "en"];
  const lines: [number, number, string][] = [
    [720, 22, copy[0]],
    [680, 11, copy[1]],
    [643, 12, `${copy[2]}: Signature Expanded BPL`],
    [619, 12, copy[3]],
    [595, 12, `${copy[4]}: ${reference}`],
    [571, 12, `${copy[5]}: ${submittedAt.slice(0, 10)}`],
    [535, 12, `${copy[6]}: ${formatUsd(scenario.price)}`],
    [511, 12, `${copy[7]}: ${formatUsd(scenario.price - scenario.downPayment)}`],
    [464, 12, copy[8]],
    [440, 12, copy[9]],
  ];
  const stream = lines.map(([y, size, value]) =>
    `BT /F1 ${size} Tf 54 ${y} Td (${escapePdfText(value)}) Tj ET\n`,
  ).join("");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Count 1 /Kids [3 0 R] >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    `<< /Length ${Buffer.byteLength(stream, "latin1")} >>\nstream\n${stream}endstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = Buffer.byteLength(pdf, "latin1");
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const tableOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  const document = `${pdf}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${tableOffset}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(document, "latin1"));
}
