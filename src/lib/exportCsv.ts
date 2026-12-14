import type { ElectionRow } from "@/types/election";

function escapeCsv(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportCsv(data: ElectionRow[], filename: string = "elezioni_padova.csv") {
  const headers = ["SEZIONE", "Tipo Elezione", "QUARTIERE", "Opzione Votata", "Voti Totali"];
  const rows = data.map((r) => [
    r.sezione.toString(),
    escapeCsv(r.tipoElezione),
    r.quartiere.toString(),
    escapeCsv(r.opzioneVotata),
    r.votiTotali.toString(),
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
