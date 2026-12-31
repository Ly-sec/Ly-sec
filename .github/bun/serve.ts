import { join } from "node:path";
import { renderProfile } from "./template";

const server = Bun.serve({
  hostname: "localhost",
  port: Number(process.env.PORT ?? 3000),
  async fetch(req) {
    const { pathname } = new URL(req.url);
    const local = Bun.file(join(import.meta.dir, "data.json"));
    const data = process.env.PROFILE_DATA_FILE
      ? Bun.file(process.env.PROFILE_DATA_FILE)
      : (await local.exists())
        ? local
        : Bun.file(join(import.meta.dir, "placeholder_data.json"));

    if (pathname === "/data.json") return new Response(data);
    if (pathname === "/" || pathname === "/profile.svg") {
      return new Response(renderProfile(await data.json()), {
        headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
      });
    }
    return new Response("Not found", { status: 404 });
  },
});

console.log(`Preview at ${server.url}`);
