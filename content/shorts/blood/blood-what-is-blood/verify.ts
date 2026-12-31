// Runs every program this Short shows through the pinned Blood compiler (and rustc): content/videos/blood/verify.ts.
import { check } from "../../../videos/blood/verify.ts";
import short from "./short.json";

await check(short);
