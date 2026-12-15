import { describe, expect, it } from "vitest";
import { formatLabel, normalizzaOpzione, quartiereLabel } from "@/lib/formatText";

describe("normalizzaOpzione", () => {
  it("porta al formato canonico le varianti storiche", () => {
    expect(normalizzaOpzione("PARTITO DEMOCRATICO")).toBe("Partito Democratico");
    expect(normalizzaOpzione("BEAN_PIETRO")).toBe("Bean Pietro");
    expect(normalizzaOpzione("PIETRO_BEAN")).toBe("Bean Pietro");
    expect(normalizzaOpzione("20) MICALIZZI")).toBe("Micalizzi");
    expect(normalizzaOpzione("08) BRESSA")).toBe("Bressa");
    expect(normalizzaOpzione("25) PIVA")).toBe("Piva");
    expect(normalizzaOpzione("STEFANO_ARTUSO")).toBe("Artuso Stefano");
    expect(normalizzaOpzione("03) BENETAZZO")).toBe("Benetazzo");
  });

  it("gestisce valori sconosciuti senza lanciare errori", () => {
    expect(normalizzaOpzione("")).toBe("");
    expect(normalizzaOpzione("NUOVO_CANDIDATO")).toBe(formatLabel("NUOVO_CANDIDATO"));
  });
});

describe("quartiereLabel", () => {
  it("usa sempre la dicitura Quartiere N", () => {
    expect(quartiereLabel(1)).toBe("Quartiere 1");
    expect(quartiereLabel("4.0")).toBe("Quartiere 4");
  });
});
