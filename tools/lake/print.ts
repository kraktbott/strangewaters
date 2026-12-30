/** Prints one throwaway lake. SPOILERS: node tools/lake/print.ts <number> [papers] */
import { drawLake } from '../../src/lake/secrets';
import { whyUnfair } from '../../src/lake/solver';

export function print(seed: number, answers: boolean): string {
  const l = drawLake(seed, whyUnfair), out: string[] = [];
  for (const t of l.order) {
    out.push(`\n[${t}]`, ...l.papers.filter((p) => p.target === t).map((p) => `  ${p.late ? '(late) ' : ''}${p.from}: ${p.text}`));
    if (answers) out.push(`  = ${t === 'hidA' ? l.hidA.map((v) => v.toFixed(3)) : t === 'hidB' ? `${l.hidB.map((v) => v.toFixed(3))} ${JSON.stringify(l.hidBSky)}` : JSON.stringify(l.needs[t])}`);
  }
  return out.join('\n');
}
