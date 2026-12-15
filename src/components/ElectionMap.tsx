import { useRef, useEffect, useMemo } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { ElectionRow, AggregatedSection } from "@/types/election";
import { formatLabel, quartiereLabel } from "@/lib/formatText";
import { getColor, getDivergingColor } from "@/lib/aggregation";

interface Props {
  data: ElectionRow[];
  geoData: GeoJSON.FeatureCollection | null;
  comparisonMode: boolean;
  quartiere: string;
  selectedSezione: number | null;
  onSectionClick?: (sezione: number) => void;
  aggA: Map<number, AggregatedSection>;
  aggB: Map<number, AggregatedSection>;
  maxVoti: number;
  rawDeltaMap: Map<number, number>;
  maxAbsRaw: number;
  isMobile: boolean;
}

function MapEffects({
  geoData, data, quartiere, selectedSezione, onSectionClick,
  aggA, aggB, comparisonMode,
  maxVoti, rawDeltaMap, maxAbsRaw, isMobile,
}: {
  geoData: GeoJSON.FeatureCollection | null;
  data: ElectionRow[];
  quartiere: string;
  selectedSezione: number | null;
  onSectionClick?: (sezione: number) => void;
  aggA: Map<number, AggregatedSection>;
  aggB: Map<number, AggregatedSection>;
  comparisonMode: boolean;
  maxVoti: number;
  rawDeltaMap: Map<number, number>;
  maxAbsRaw: number;
  isMobile: boolean;
}) {
  const map = useMap();
  const selectedRef = useRef<number | null>(null);
  const styleRef = useRef<(sez: number, selected: boolean) => L.PathOptions>(() => ({
    weight: 0.5, color: "#ffffff", fillOpacity: 0.7,
  }));
  const layerRef = useRef<L.GeoJSON | null>(null);
  const zoomRef = useRef<L.Control | null>(null);
  const legendRef = useRef<L.Control | null>(null);

  const comuneBounds = useMemo(() => {
    if (!geoData) return null;
    const b = L.geoJSON(geoData).getBounds();
    return b.isValid() ? b : null;
  }, [geoData]);

  const activeDelta = rawDeltaMap;
  const maxAbsDelta = maxAbsRaw;

  useEffect(() => {
    if (zoomRef.current) map.removeControl(zoomRef.current);
    zoomRef.current = L.control.zoom({ position: isMobile ? "bottomright" : "topleft" }).addTo(map);
    return () => {
      if (zoomRef.current) { map.removeControl(zoomRef.current); zoomRef.current = null; }
    };
  }, [map, isMobile]);

  useEffect(() => {
    if (!comuneBounds) return;
    map.setMaxBounds(comuneBounds.pad(0.05));
    map.setMinZoom(Math.max(10, map.getBoundsZoom(comuneBounds, false)));
    map.setMaxZoom(18);
    map.options.maxBoundsViscosity = 1;
  }, [comuneBounds, map]);

  useEffect(() => {
    if (!quartiere || quartiere === "__all__") {
      if (comuneBounds) map.fitBounds(comuneBounds);
      else map.setView([45.4064, 11.8768], 13);
      return;
    }
    if (!geoData) return;
    const qNum = parseInt(quartiere);
    const sezioni = new Set(data.filter((r) => r.quartiere === qNum).map((r) => r.sezione));
    const filtered = geoData.features.filter(
      (f) => sezioni.has(parseInt(f.properties?.Sezione_Elettorale, 10))
    );
    if (filtered.length === 0) {
      if (comuneBounds) map.fitBounds(comuneBounds);
      else map.setView([45.4064, 11.8768], 13);
      return;
    }
    const fc: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: filtered };
    const bounds = L.geoJSON(fc).getBounds();
    if (bounds.isValid()) map.fitBounds(bounds, { padding: [20, 20] });
  }, [quartiere, geoData, data, map, comuneBounds]);

  useEffect(() => {
    if (legendRef.current) { map.removeControl(legendRef.current); legendRef.current = null; }
    const legend = new L.Control({ position: isMobile ? "bottomleft" : "bottomright" });
    legend.onAdd = () => {
      const div = L.DomUtil.create("div", "map-legend");
      if (comparisonMode) {
        div.innerHTML = `<div class="map-legend-title">Differenza (voti)</div>` +
          [-1, -0.5, 0, 0.5, 1].map((s) => {
            const mx = maxAbsRaw;
            const val = s * mx;
            const c = getDivergingColor(val, mx);
            const label = s === 0 ? "0" : (val > 0 ? "+" : "") + Math.round(val).toLocaleString("it-IT");
            return `<div class="map-legend-row"><span class="map-legend-swatch" style="background:${c}"></span><span class="map-legend-value">${label}</span></div>`;
          }).join("");
      } else {
        div.innerHTML = `<div class="map-legend-title">Voti</div>` +
          [0, 0.25, 0.5, 0.75, 1].map((s) => {
            const c = getColor(s);
            return `<div class="map-legend-row"><span class="map-legend-swatch" style="background:${c}"></span><span class="map-legend-value">${Math.round(s * maxVoti).toLocaleString("it-IT")}</span></div>`;
          }).join("");
      }
      return div;
    };
    legendRef.current = legend;
    legend.addTo(map);
    return () => { if (legendRef.current) { map.removeControl(legendRef.current); legendRef.current = null; } };
  }, [map, comparisonMode, maxVoti, maxAbsRaw, isMobile]);

  useEffect(() => {
    selectedRef.current = selectedSezione;
    if (!geoData) return;

    const getStyle = (sez: number, selected: boolean) => {
      const infoA = aggA.get(sez);
      const fillColor = comparisonMode
        ? (activeDelta.has(sez) ? getDivergingColor(activeDelta.get(sez) ?? 0, maxAbsDelta) : "#f3f4f6")
        : (infoA && infoA.voti > 0 ? getColor(infoA.voti / maxVoti) : "#f3f4f6");
      if (selected) {
        return { weight: 2.5, color: "hsl(243,75%,59%)", fillOpacity: 0.9, fillColor };
      }
      const isolating = selectedSezione !== null;
      return { weight: 0.5, color: "#ffffff", fillOpacity: isolating ? 0.5 : 0.7, fillColor };
    };
    styleRef.current = getStyle;

    if (!layerRef.current) {
      const layer = L.geoJSON(geoData, {
        style: () => ({ weight: 0.5, color: "#ffffff", fillOpacity: 0.7 }),
        onEachFeature: (feature, lyr) => {
          const sez = parseInt(feature.properties?.Sezione_Elettorale, 10);

          (lyr as L.Polygon).on({
            mouseover: () => {
              if (!window.matchMedia("(hover: hover)").matches) return;
              if (selectedRef.current !== null) return;
              (lyr as L.Polygon).setStyle({ weight: 2, color: "hsl(243,75%,59%)", fillOpacity: 0.9 });
              (lyr as L.Polygon).bringToFront();
            },
            mouseout: () => {
              (lyr as L.Polygon).setStyle(styleRef.current(sez, selectedRef.current === sez));
            },
            click: () => {
              if (selectedRef.current === sez) {
                selectedRef.current = null;
                (lyr as L.Polygon).setStyle(styleRef.current(sez, false));
                onSectionClick?.(0);
              } else {
                selectedRef.current = sez;
                (lyr as L.Polygon).setStyle(styleRef.current(sez, true));
                map.fitBounds((lyr as L.Polygon).getBounds(), { padding: isMobile ? [40, 40] : [80, 80], maxZoom: 16 });
                onSectionClick?.(sez);
              }
            },
          });
        },
      }).addTo(map);

      layerRef.current = layer;
    }

    layerRef.current.eachLayer((lyr) => {
      const layer = lyr as L.Polygon;
      const sez = parseInt((layer.feature as GeoJSON.Feature)?.properties?.Sezione_Elettorale, 10);
      if (!sez) return;

      const isSelected = sez === selectedSezione;
      layer.setStyle(styleRef.current(sez, isSelected));
      layer.unbindTooltip();

      const infoA2 = aggA.get(sez);
      const infoB2 = aggB.get(sez);
      const vA = infoA2?.voti ?? 0;
      const vB = infoB2?.voti ?? 0;
      let tooltipHtml: string;
      if (comparisonMode) {
        const raw = rawDeltaMap.get(sez) ?? 0;
        const rawColor = raw > 0 ? "#2563eb" : raw < 0 ? "#dc2626" : "#6b7280";
        const rawArrow = raw > 0 ? "▲" : raw < 0 ? "▼" : "–";
        tooltipHtml = `<div class="map-tooltip-title">Sezione ${sez}</div>
          <div class="map-tooltip-row"><b>${quartiereLabel(infoA2?.quartiere ?? 0)}</b></div>
          <div class="map-tooltip-row">A: <b>${vA.toLocaleString("it-IT")}</b> · B: <b>${vB.toLocaleString("it-IT")}</b></div>
          <div class="map-tooltip-row">Differenza voti: <b style="color:${rawColor}">${rawArrow} ${raw > 0 ? "+" : ""}${raw.toLocaleString("it-IT")}</b></div>`;
      } else {
        tooltipHtml = `<div class="map-tooltip-title">Sezione ${sez}</div>
          <div class="map-tooltip-row"><b>${quartiereLabel(infoA2?.quartiere ?? 0)}</b></div>
          <div class="map-tooltip-row">Opzione: <b>${formatLabel(infoA2?.opzione ?? "-")}</b></div>
          <div class="map-tooltip-row">Voti: <b>${(infoA2?.voti ?? 0).toLocaleString("it-IT")}</b></div>`;
      }

      layer.bindTooltip(tooltipHtml, { sticky: true, className: "map-tooltip", direction: "top", offset: [0, -10] });
    });
  }, [geoData, map, selectedSezione, aggA, aggB, comparisonMode, maxVoti, rawDeltaMap, maxAbsRaw, activeDelta, maxAbsDelta, onSectionClick, isMobile]);

  return null;
}

export default function ElectionMap({
  data, geoData, comparisonMode, quartiere, selectedSezione,
  onSectionClick, aggA, aggB, maxVoti,
  rawDeltaMap, maxAbsRaw, isMobile,
}: Props) {
  return (
    <MapContainer center={[45.4064, 11.8768]} zoom={13} className="h-full w-full" zoomControl={false}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        opacity={1}
      />
      <MapEffects
        geoData={geoData} data={data} quartiere={quartiere}
        selectedSezione={selectedSezione}
        onSectionClick={onSectionClick}
        aggA={aggA} aggB={aggB}
        comparisonMode={comparisonMode} maxVoti={maxVoti} rawDeltaMap={rawDeltaMap}
        maxAbsRaw={maxAbsRaw} isMobile={isMobile}
      />
    </MapContainer>
  );
}