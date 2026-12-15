import { posix } from 'node:path';
import MCR from 'monocart-coverage-reports';

const isAppSource = (file) => /^src\/.*\.(js|jsx)$/.test(file);

const normalizeSourcePath = (file, { distFile }) => {
  const path = file.replace(/^127\.0\.0\.1-4174\/(?=src\/)/, '');
  // Vite's inline maps often list only the original file's basename.
  if (distFile && isAppSource(distFile) && path === posix.basename(distFile)) {
    return distFile;
  }
  return path;
};

export default class CoverageReporter {
  async onEnd(result) {
    const coverage = MCR({
      name: 'Frontend Playwright coverage',
      outputDir: 'coverage/frontend',
      reports: ['v8', 'console-summary'],
      sourcePath: normalizeSourcePath,
      sourceFilter: isAppSource,
      all: { dir: 'src', filter: (file) => /\.(js|jsx)$/.test(file) },
    });

    let collected = false;
    for (const test of this.suite.allTests()) {
      for (const attempt of test.results) {
        if (attempt.status !== 'passed') continue;
        const attachment = attempt.attachments.find(({ name }) => name === 'v8-coverage');
        if (!attachment?.body) continue;
        const entries = JSON.parse(attachment.body.toString('utf8'));
        if (entries.length === 0) continue;
        await coverage.add(entries);
        collected = true;
      }
    }

    if (!collected) {
      console.error('No frontend coverage was collected from passing tests.');
      return result.status === 'passed' ? { status: 'failed' } : undefined;
    }
    const report = await coverage.generate();
    if (!report?.summary.lines.covered) {
      console.error('No executed lines could be mapped to frontend source files.');
      return result.status === 'passed' ? { status: 'failed' } : undefined;
    }
  }

  onBegin(_config, suite) {
    this.suite = suite;
  }
}
