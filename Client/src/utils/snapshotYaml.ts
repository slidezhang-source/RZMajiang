import type { DecisionSnapshot } from '@engine/types/snapshot';

export const SNAPSHOT_EXPORT_FORMAT = 'rzmajiang-ai-decision-snapshots' as const;
export const SNAPSHOT_EXPORT_SCHEMA_VERSION = 1 as const;

export interface SnapshotExportDocument {
  format: typeof SNAPSHOT_EXPORT_FORMAT;
  schemaVersion: typeof SNAPSHOT_EXPORT_SCHEMA_VERSION;
  exportedAt: string;
  snapshotCount: number;
  snapshots: DecisionSnapshot[];
}

export type YamlValue = null | boolean | number | string | YamlValue[] | { [key: string]: YamlValue };

export function createSnapshotExportDocument(
  snapshots: DecisionSnapshot[],
  exportedAt = new Date(),
): SnapshotExportDocument {
  return {
    format: SNAPSHOT_EXPORT_FORMAT,
    schemaVersion: SNAPSHOT_EXPORT_SCHEMA_VERSION,
    exportedAt: exportedAt.toISOString(),
    snapshotCount: snapshots.length,
    snapshots,
  };
}

export function snapshotsToYaml(
  snapshots: DecisionSnapshot[],
  exportedAt = new Date(),
): string {
  const document = createSnapshotExportDocument(snapshots, exportedAt);
  return `---\n${serializeYaml(document as unknown as YamlValue)}\n`;
}

export function downloadSnapshotsAsYaml(
  snapshots: DecisionSnapshot[],
  fileName: string,
): void {
  if (snapshots.length === 0) return;

  const blob = new Blob([snapshotsToYaml(snapshots)], {
    type: 'application/yaml;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function snapshotFileName(snapshot?: DecisionSnapshot): string {
  if (snapshot) {
    return `rzmajiang-snapshot-${snapshot.decisionId}-player-${snapshot.playerId}.yaml`;
  }
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  return `rzmajiang-snapshots-${timestamp}.yaml`;
}

export function serializeYaml(value: YamlValue, indent = 0): string {
  const padding = ' '.repeat(indent);

  if (isScalar(value)) {
    return `${padding}${serializeScalar(value)}`;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return `${padding}[]`;
    return value.map(item => {
      if (isScalar(item)) return `${padding}- ${serializeScalar(item)}`;
      return `${padding}-\n${serializeYaml(item, indent + 2)}`;
    }).join('\n');
  }

  const entries = Object.entries(value);
  if (entries.length === 0) return `${padding}{}`;
  return entries.map(([key, item]) => {
    const yamlKey = /^[A-Za-z_][A-Za-z0-9_-]*$/.test(key) ? key : JSON.stringify(key);
    if (isScalar(item)) {
      return `${padding}${yamlKey}: ${serializeScalar(item)}`;
    }
    if (Array.isArray(item) && item.length === 0) {
      return `${padding}${yamlKey}: []`;
    }
    if (!Array.isArray(item) && Object.keys(item).length === 0) {
      return `${padding}${yamlKey}: {}`;
    }
    return `${padding}${yamlKey}:\n${serializeYaml(item, indent + 2)}`;
  }).join('\n');
}

function isScalar(value: YamlValue): value is null | boolean | number | string {
  return value === null || typeof value !== 'object';
}

function serializeScalar(value: null | boolean | number | string): string {
  if (value === null) return 'null';
  if (typeof value === 'string') return JSON.stringify(value);
  return String(value);
}
