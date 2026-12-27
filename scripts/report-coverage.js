const fs = require('node:fs');
const path = require('node:path');
const v8toIstanbul = require('v8-to-istanbul');
const libCoverage = require('istanbul-lib-coverage');
const libReport = require('istanbul-lib-report');
const reports = require('istanbul-reports');

async function main() {
  const rawDir = path.resolve(process.cwd(), 'coverage-raw');
  const outDir = path.resolve(process.cwd(), 'coverage');
  if (!fs.existsSync(rawDir)) {
    console.error('Không thấy coverage-raw/.');
    process.exit(1);
  }

  const coverageMap = libCoverage.createCoverageMap({});
  for (const file of fs.readdirSync(rawDir).filter((f) => f.endsWith('.json'))) {
    const entries = JSON.parse(fs.readFileSync(path.join(rawDir, file), 'utf8'));
    for (const entry of entries) {
      const pathname = new URL(entry.url).pathname.replace(/^\/+/, '');
      const absPath = path.resolve(process.cwd(), pathname);
      if (!fs.existsSync(absPath)) continue;

      const source = fs.readFileSync(absPath, 'utf8');
      const converter = v8toIstanbul(absPath, 0, { source });
      await converter.load();
      converter.applyCoverage(entry.functions);
      coverageMap.merge(converter.toIstanbul());
    }
  }

  fs.mkdirSync(outDir, { recursive: true });
  const context = libReport.createContext({
    dir: outDir,
    coverageMap,
    watermarks: {
      statements: [50, 80],
      functions: [50, 80],
      branches: [50, 80],
      lines: [50, 80],
    },
  });
  reports.create('html').execute(context);
  reports.create('json-summary').execute(context);
  reports.create('text').execute(context);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
