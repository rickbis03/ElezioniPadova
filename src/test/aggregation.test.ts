import { describe, it, expect } from "vitest";
import type { ElectionRow } from "@/types/election";
import {
  aggregateBySezione,
  aggregateTotalBySezione,
  computeTopCandidates,
  getColor,
  hexLerp,
  getDivergingColor,
} from "@/lib/aggregation";
import { extractYear, cleanInt, formatLabel, sortElectionTypes } from "@/lib/formatText";
import { isPreferenze } from "@/components/SectionHistoryChart";

function makeRow(overrides: Partial<ElectionRow> = {}): ElectionRow {
  return {
    sezione: 1,
    tipoElezione: "Comunali 2022",
    quartiere: 1,
    opzioneVotata: "PD",
    votiTotali: 100,
    ...overrides,
  };
}

describe("computeTopCandidates", () => {
  it("sceglie l'elezione con preferenze dello stesso anno del filtro", () => {
    const data = [
      makeRow({ sezione: 1, tipoElezione: "Pref. Comunali 2022", opzioneVotata: "Bressa Antonio", votiTotali: 120 }),
      makeRow({ sezione: 1, tipoElezione: "Pref. Comunali 2022", opzioneVotata: "Bean Pietro", votiTotali: 200 }),
      makeRow({ sezione: 1, tipoElezione: "Pref. Regionali 2025", opzioneVotata: "Micalizzi Andrea", votiTotali: 400 }),
    ];
    const top = computeTopCandidates(data, "Comunali 2022");
    expect(top.get(1)).toEqual({
      nome: "Bean Pietro",
      voti: 200,
      elezione: "Pref. Comunali 2022",
    });
  });

  it("usa l'elezione più recente se il filtro non ha preferenze dello stesso anno", () => {
    const data = [
      makeRow({ sezione: 2, tipoElezione: "Pref. Comunali 2017", opzioneVotata: "Bressa Antonio", votiTotali: 90 }),
      makeRow({ sezione: 2, tipoElezione: "Pref. Regionali 2025", opzioneVotata: "Micalizzi Andrea", votiTotali: 300 }),
    ];
    expect(computeTopCandidates(data, "Regionali 2020").get(2)?.nome).toBe("Micalizzi Andrea");
  });

  it("restituisce una mappa vuota senza elezioni con preferenze", () => {
    expect(computeTopCandidates([makeRow()], "Comunali 2022").size).toBe(0);
  });
});

describe("aggregateBySezione", () => {
  it("aggrega voti per sezione", () => {
    const data = [
      makeRow({ sezione: 1, votiTotali: 50 }),
      makeRow({ sezione: 1, votiTotali: 30 }),
      makeRow({ sezione: 2, votiTotali: 20 }),
    ];
    const result = aggregateBySezione(data, { tipoElezione: "", partito: "" }, "");
    expect(result.get(1)?.voti).toBe(80);
    expect(result.get(2)?.voti).toBe(20);
  });

  it("filtra per tipoElezione", () => {
    const data = [
      makeRow({ sezione: 1, tipoElezione: "Comunali 2022", votiTotali: 50 }),
      makeRow({ sezione: 1, tipoElezione: "Regionali 2020", votiTotali: 30 }),
    ];
    const result = aggregateBySezione(data, { tipoElezione: "Comunali 2022", partito: "" }, "");
    expect(result.get(1)?.voti).toBe(50);
  });

  it("filtra per partito", () => {
    const data = [
      makeRow({ sezione: 1, opzioneVotata: "PD", votiTotali: 50 }),
      makeRow({ sezione: 1, opzioneVotata: "FI", votiTotali: 30 }),
    ];
    const result = aggregateBySezione(data, { tipoElezione: "", partito: "PD" }, "");
    expect(result.get(1)?.voti).toBe(50);
  });

  it("filtra per quartiere", () => {
    const data = [
      makeRow({ sezione: 1, quartiere: 1, votiTotali: 50 }),
      makeRow({ sezione: 2, quartiere: 2, votiTotali: 30 }),
    ];
    const result = aggregateBySezione(data, { tipoElezione: "", partito: "" }, "1");
    expect(result.has(1)).toBe(true);
    expect(result.has(2)).toBe(false);
  });
});

describe("aggregateTotalBySezione", () => {
  it("somma tutti i voti per sezione", () => {
    const data = [
      makeRow({ sezione: 1, votiTotali: 50 }),
      makeRow({ sezione: 1, opzioneVotata: "FI", votiTotali: 30 }),
      makeRow({ sezione: 2, votiTotali: 20 }),
    ];
    const result = aggregateTotalBySezione(data, "", "");
    expect(result.get(1)).toBe(80);
    expect(result.get(2)).toBe(20);
  });
});

describe("getColor", () => {
  it("restituisce colore HSL valido", () => {
    const c = getColor(0.5);
    expect(c).toContain("hsl");
  });

  it("ratio 0 = chiaro", () => {
    const c = getColor(0);
    expect(c).toBe("hsl(220,70%,95%)");
  });

  it("ratio 1 = scuro", () => {
    const c = getColor(1);
    expect(c).toBe("hsl(220,90%,40%)");
  });
});

describe("hexLerp", () => {
  it("interpolazione a metà", () => {
    const result = hexLerp("#000000", "#ffffff", 0.5);
    expect(result).toBe("rgb(128,128,128)");
  });

  it("t=0 restituisce primo colore", () => {
    const result = hexLerp("#ff0000", "#0000ff", 0);
    expect(result).toBe("rgb(255,0,0)");
  });

  it("t=1 restituisce secondo colore", () => {
    const result = hexLerp("#ff0000", "#0000ff", 1);
    expect(result).toBe("rgb(0,0,255)");
  });
});

describe("getDivergingColor", () => {
  it("delta 0 = neutro", () => {
    expect(getDivergingColor(0, 10)).toBe("#f9fafb");
  });

  it("maxAbs 0 = neutro", () => {
    expect(getDivergingColor(5, 0)).toBe("#f9fafb");
  });

  it("positivo = blu", () => {
    const c = getDivergingColor(10, 10);
    expect(c).toContain("rgb");
  });

  it("negativo = rosso", () => {
    const c = getDivergingColor(-10, 10);
    expect(c).toContain("rgb");
  });
});

describe("extractYear", () => {
  it("estrae anno da stringa", () => {
    expect(extractYear("Comunali 2022")).toBe(2022);
    expect(extractYear("Pref. Comunali 2017")).toBe(2017);
  });

  it("nessun anno = 9999", () => {
    expect(extractYear("Senza anno")).toBe(9999);
  });
});

describe("cleanInt", () => {
  it("arrotonda a intero", () => {
    expect(cleanInt(1.0)).toBe(1);
    expect(cleanInt(1.7)).toBe(2);
    expect(cleanInt(1.2)).toBe(1);
  });
});

describe("formatLabel", () => {
  it("sostituisce underscore e title case, preserva abbreviazioni", () => {
    expect(formatLabel("VOTI_SI")).toBe("Voti SI");
    expect(formatLabel("PARTITO_DEMOCRATICO")).toBe("Partito Democratico");
    expect(formatLabel("PD")).toBe("PD");
    expect(formatLabel("LSP")).toBe("LSP");
  });

  it("stringa vuota", () => {
    expect(formatLabel("")).toBe("");
  });
});

describe("sortElectionTypes", () => {
  it("ordina cronologicamente", () => {
    const types = ["Comunali 2022", "Regionali 2020", "Pref. Comunali 2017"];
    const sorted = sortElectionTypes(types);
    expect(sorted[0]).toContain("2017");
    expect(sorted[1]).toContain("2020");
    expect(sorted[2]).toContain("2022");
  });

  it("stesso anno: liste prima delle preferenze", () => {
    const types = ["Pref. Comunali 2022", "Comunali 2022"];
    const sorted = sortElectionTypes(types);
    expect(sorted[0]).toBe("Comunali 2022");
    expect(sorted[1]).toBe("Pref. Comunali 2022");
  });
});

describe("isPreferenze", () => {
  it("riconosce elezioni preferenze", () => {
    expect(isPreferenze("Pref. Comunali 2022")).toBe(true);
    expect(isPreferenze("Pref. Regionali 2025")).toBe(true);
    expect(isPreferenze("Pref. Comunali 2017")).toBe(true);
    expect(isPreferenze("Pref. Regionali 2020")).toBe(true);
  });

  it("riconosce elezioni liste", () => {
    expect(isPreferenze("Comunali 2022")).toBe(false);
    expect(isPreferenze("Regionali 2020")).toBe(false);
    expect(isPreferenze("Senza prefisso")).toBe(false);
  });
});
