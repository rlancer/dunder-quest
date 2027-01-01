// Runs every program this Short shows through the pinned Blood compiler (and gcc, and rustc), and holds it to the series' limits.
import { verifyShort } from "../../../videos/blood/heap/verify.ts";
import { check } from "../../../videos/blood/verify.ts";

const short = await Bun.file(`${import.meta.dir}/short.json`).json();
verifyShort(short);
await check(short);
