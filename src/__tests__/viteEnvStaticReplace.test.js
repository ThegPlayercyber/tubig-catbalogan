import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getStorageBackend, isSupabaseConfigured } from '../services/storageAdapter.js';

function collectSourceFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      results.push(...collectSourceFiles(fullPath));
    } else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

const UNSAFE_ENV_PATTERNS = [
  /import\.meta\?\.env/,
  /import\.meta\.env\?\./,
  /import\.meta\??\[\s*['"]env['"]\s*\]/,
  /import\.meta\.env\s*\[/,
  /\b(?:const|let|var)\s+(?:\w+|\{[^}]*\})\s*=\s*import\.meta\.env\b/,
];

describe('Vite static import.meta.env replacement', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('uses only statically replaceable import.meta.env.VITE_* accesses in app source', () => {
    const srcRoot = path.resolve(process.cwd(), 'src');
    const files = collectSourceFiles(srcRoot);
    const offenders = [];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      if (UNSAFE_ENV_PATTERNS.some((re) => re.test(content))) {
        offenders.push(path.relative(process.cwd(), file));
      }
    }

    expect(offenders).toEqual([]);
  });

  it('detects Supabase configuration dynamically via import.meta.env.VITE_*', () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    expect(isSupabaseConfigured()).toBe(false);
    expect(getStorageBackend()).toBe('localStorage');

    vi.stubEnv('VITE_SUPABASE_URL', 'https://example-project.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'sb_publishable_test_key');
    expect(isSupabaseConfigured()).toBe(true);
    expect(getStorageBackend()).toBe('supabase');

    // Missing one of the two vars stays in localStorage mode
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    expect(isSupabaseConfigured()).toBe(false);
    expect(getStorageBackend()).toBe('localStorage');
  });

  it('trims PIN env vars and falls back to defaults for whitespace-only values', async () => {
    vi.stubEnv('VITE_UNIVERSAL_BRGY_PIN', ' 4321 ');
    vi.stubEnv('VITE_DISPATCHER_PIN', '   ');
    vi.resetModules();
    const dataMod = await import('../data/catbaloganData.js');
    expect(dataMod.UNIVERSAL_BARANGAY_PIN).toBe('4321');
    expect(dataMod.DISPATCHER_PIN).toBe('8888');
  });

  it('statically bakes VITE_* values into a real Vite production bundle', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tubig-env-test-'));
    const entryFile = path.join(tmpDir, 'entry.js');
    const sentinelUrl = 'https://sentinel-check.supabase.co';
    const sentinelKey = 'sb_publishable_sentinel_test_only';
    const sentinelBrgyPin = '2468';
    const sentinelDispPin = '1357';

    // Temporarily clear any VITE_* vars already loaded into process.env by Vitest
    // so Vite loads the sentinel values strictly from tmpDir/.env.production.
    const envKeys = [
      'VITE_SUPABASE_URL',
      'VITE_SUPABASE_ANON_KEY',
      'VITE_UNIVERSAL_BRGY_PIN',
      'VITE_DISPATCHER_PIN',
    ];
    const savedEnv = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));
    for (const k of envKeys) delete process.env[k];

    fs.writeFileSync(
      path.join(tmpDir, '.env.production'),
      [
        `VITE_SUPABASE_URL=${sentinelUrl}`,
        `VITE_SUPABASE_ANON_KEY=${sentinelKey}`,
        `VITE_UNIVERSAL_BRGY_PIN=${sentinelBrgyPin}`,
        `VITE_DISPATCHER_PIN=${sentinelDispPin}`,
      ].join('\n')
    );

    const adapterPath = path
      .resolve(process.cwd(), 'src/services/storageAdapter.js')
      .replace(/\\/g, '/');
    const dataPath = path
      .resolve(process.cwd(), 'src/data/catbaloganData.js')
      .replace(/\\/g, '/');

    fs.writeFileSync(
      entryFile,
      [
        `import { isSupabaseConfigured, getStorageBackend } from '${adapterPath}';`,
        `import { UNIVERSAL_BARANGAY_PIN, DISPATCHER_PIN } from '${dataPath}';`,
        `console.log(isSupabaseConfigured(), getStorageBackend(), UNIVERSAL_BARANGAY_PIN, DISPATCHER_PIN);`,
      ].join('\n')
    );

    try {
      const output = await build({
        configFile: false,
        logLevel: 'silent',
        envDir: tmpDir,
        mode: 'production',
        build: {
          write: false,
          minify: true,
          rollupOptions: {
            input: entryFile,
          },
        },
      });

      const results = Array.isArray(output) ? output : [output];
      const bundledJs = results
        .flatMap((r) => r.output || [])
        .filter((item) => item.type === 'chunk')
        .map((chunk) => chunk.code)
        .join('\n');

      expect(bundledJs).toContain(sentinelUrl);
      expect(bundledJs).toContain(sentinelKey);
      expect(bundledJs).toContain(`"${sentinelBrgyPin}"`);
      expect(bundledJs).toContain(`"${sentinelDispPin}"`);
      expect(bundledJs).not.toMatch(/import\.meta\.env/);
      expect(bundledJs).not.toMatch(/import\.meta\?\.env/);
    } finally {
      for (const k of envKeys) {
        if (savedEnv[k] === undefined) delete process.env[k];
        else process.env[k] = savedEnv[k];
      }
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }, 15000);
});
