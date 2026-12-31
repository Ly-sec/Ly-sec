import { join } from "node:path";
import { generateStats } from "./bun_stats";
import { renderProfile } from "./template";

const output = join(import.meta.dir, "../../profile.svg");
const fixture = process.env.PROFILE_DATA_FILE;
const placeholder = join(import.meta.dir, "placeholder_data.json");

const stats =
  fixture || !(process.env.TOKEN || process.env.GITHUB_TOKEN)
    ? await Bun.file(fixture || placeholder).json()
    : await generateStats();

await Bun.write(output, renderProfile(stats));
console.log(`Wrote ${output}`);
