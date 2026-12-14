// Run the Box Office demos with Bun and the DuckDB CLI, one fresh session per lesson.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import bank from "../../lessons/databases.json";

const endings: Record<string, string> = {
  "data-lakes": "1,20\n2,55",
  "schema-evolution": "50,3,1,2",
  "tables-and-keys": "7,Jo,B4\n8,Josephine,B5",
  "joins-and-totals": "Lee,2\nKim,0",
  "oltp-vs-olap": "2",
  "transactions": "1",
  "indexes-and-scans": "25000,25.0",
  "duckdb-and-parquet": "York,2,45\nBath,1,30",
  "reporting-grain": "Jo,2",
  "replication-lag": "7,false,true",
  "sharding": "20.0",
  "safe-retries": "B4,false",
};

for (const { slug, cards } of bank.lessons) {
  const dir = mkdtempSync(join(tmpdir(), "box-office-"));
  try {
    const sql = cards.map(card => card.code.join("\n")).join("\n");
    const run = Bun.spawnSync(["duckdb", "-no-agent", "-bail", "-csv", "-noheader", ":memory:"], {
      cwd: dir, stdin: Buffer.from(sql + "\n"),
    });
    const output = run.stdout.toString().replaceAll("\r\n", "\n").trim();
    if (run.exitCode !== 0 || !("\n" + output).endsWith("\n" + endings[slug])) {
      throw new Error(`${slug}: expected final rows ${endings[slug]}, got ${output}\n${run.stderr}`);
    }
    console.log(slug, "OK");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
