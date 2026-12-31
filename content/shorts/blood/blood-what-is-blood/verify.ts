// Runs every program this Short shows through the pinned Blood compiler (and the C one): content/videos/blood/verify.ts.
// Then cuts its shots into frames for the page to draw.
import { frames } from "../../../videos/blood/shots.ts";
import { check } from "../../../videos/blood/verify.ts";
import short from "./short.json";

await check(short);
await frames(import.meta.dir);
