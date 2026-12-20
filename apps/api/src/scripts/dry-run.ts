/**
 * Testa os conectores sem banco de dados: busca, normaliza e mostra um resumo.
 *   npm run sync:dry -w @devradar/api
 */
import { normalizeRawJob } from '../sources/normalize.js';
import { buildConnectors } from '../sources/registry.js';

for (const connector of buildConnectors()) {
  try {
    const raw = await connector.fetchJobs();
    const results = raw.map((r) => normalizeRawJob(r, connector));
    const closed = raw.filter((r, i) => r.closed && 'job' in results[i]!).length;
    const kept = results.flatMap((r, i) => ('job' in r && !raw[i]!.closed ? [r.job] : []));
    const skipped = results.filter((r) => 'skip' in r).reduce<Record<string, number>>((acc, r) => {
      if ('skip' in r) acc[r.skip] = (acc[r.skip] ?? 0) + 1;
      return acc;
    }, {});
    console.log(`\n${connector.name}: ${raw.length} lidas, ${kept.length} aceitas${closed ? `, ${closed} já encerradas` : ''}`, skipped);
    for (const job of kept.slice(0, 5)) {
      console.log(`  • [${job.seniority}/${job.workMode}${job.noExperience ? '/sem-exp' : ''}] ${job.title} — ${job.company} (${job.state ?? job.location ?? '-'}) [${job.technologies.join(', ')}]`);
      console.log(`    ${job.applyUrl}`);
    }
  } catch (error) {
    console.log(`\n${connector.name}: FALHOU — ${(error as Error).message}`);
  }
}
