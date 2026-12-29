/**
 * Índice das extrações oficiais incorporadas à edição estática do Observatório.
 * Gerado a partir de consultas reais ao Comex Stat/MDIC; cada arquivo em
 * public/embedded/ só é baixado quando os filtros ativos correspondem
 * EXATAMENTE à sua chave (família, produtos/NCM, período, direção,
 * granularidade e versão do catálogo), validados por doesSnapshotMatchParams.
 */
export interface EmbeddedSnapshotEntry {
  key: string;
  file: string;
}

export const EMBEDDED_SNAPSHOTS: EmbeddedSnapshotEntry[] = [
  { key: '2026.12-gecex948|comparative|import|all|crude_oil,diesel,fuel_oil,gasoline,jet_fuel,lng,lpg,natural_gas|27090010,27101259,27101911,27101921,27101922,27111100,27111210,27111290,27111300,27111910,27112100|2025-01|2025-12|m0|via1|yoy0', file: 'default-snapshot.json' },
  { key: '2026.12-gecex948|import|import|all|crude_oil,diesel,fuel_oil,gasoline,jet_fuel,lng,lpg,natural_gas|27090010,27101259,27101911,27101921,27101922,27111100,27111210,27111290,27111300,27111910,27112100|2025-01|2025-12|m0|via1|yoy0', file: 'snapshot-import-all.json' },
  { key: '2026.12-gecex948|export|export|all|crude_oil,diesel,fuel_oil,gasoline,jet_fuel,lng,lpg,natural_gas|27090010,27101259,27101911,27101921,27101922,27111100,27111210,27111290,27111300,27111910,27112100|2025-01|2025-12|m0|via1|yoy0', file: 'snapshot-export-all.json' },
  { key: '2026.12-gecex948|comparative|import|fuels|diesel,fuel_oil,gasoline,jet_fuel,lpg|27101259,27101911,27101921,27101922,27111210,27111290,27111300,27111910|2025-01|2025-12|m0|via1|yoy0', file: 'snapshot-fuels-balance.json' },
  { key: '2026.12-gecex948|import|import|fuels|diesel|27101921|2025-01|2025-12|m1|via1|yoy0', file: 'snapshot-diesel-monthly.json' },
  { key: '2026.12-gecex948|export|export|crude|crude_oil|27090010|2025-01|2025-12|m0|via1|yoy0', file: 'snapshot-crude-export.json' },
  { key: '2026.12-gecex948|import|import|natural_gas|lng,natural_gas|27111100,27112100|2025-01|2025-12|m1|via1|yoy0', file: 'snapshot-gas-monthly.json' },
  { key: '2026.12-gecex948|import|import|fuels|lpg|27111210,27111290,27111300,27111910|2025-01|2025-12|m0|via1|yoy0', file: 'snapshot-lpg-import.json' },
];
