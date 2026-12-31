import icons from "./icons.svg" with { type: "text" };
import header from "./header.svg" with { type: "text" };
import jersey from "./fonts/jersey-10-latin.woff2" with { type: "file" };
import fontLicense from "./fonts/OFL.txt" with { type: "text" };
import type fixture from "./placeholder_data.json";

type Profile = Pick<typeof fixture, "hero" | "pinned" | "chronicle">;
const margin = 48;
const contentWidth = 1024 - 2 * margin;
const projectTop = 478;
const intro = ["“The best way to predict", "the future is to invent it.”"];

// Embed Fontsource's Latin subset so the SVG makes no network requests.
const fontData = (await Bun.file(jersey).bytes()).toBase64();

// Pollen v3, brand/colors/pollen.json.
const colors = `
  .surface { fill: #1b1b1b }
  .base { stop-color: #1b1b1b }
  .rim { fill: #ababab }
  .glints, .moonlight { fill: #f3cb8e }
  .blue { fill: #99b0c1; fill-opacity: .72 }
  .sky-blue { fill: #b6cddd }
  .card { fill: #2e2e2e; fill-opacity: .64 }
  .edge { stroke: #656565; stroke-opacity: .56 }
  .shadow { fill: #101010; fill-opacity: .72 }
  .ink { fill: #f0f0f0 }
  .muted { fill: #ababab }
  .accent, .lang0 { fill: #fd9900 }
  .lang1 { fill: #a9bccb }
  .lang2 { fill: #a4ba98 }
  .lang3 { fill: #cda8bc }
  .lang4 { fill: #f3cb8e }
  .day0 { fill: #656565; fill-opacity: .45 }
  .day1 { fill: #fd9900; fill-opacity: .28 }
  .day2 { fill: #fd9900; fill-opacity: .58 }
  .day3 { fill: #fd9900 }
  .day4 { fill: #ffe2b7 }
  @media (prefers-color-scheme: light) {
    .surface { fill: #faf8f4 }
    .base { stop-color: #faf8f4 }
    .rim { fill: #2e2e2e }
    .glints { fill: #935900 }
    .blue { fill: #3b5f75; fill-opacity: 1 }
    .sky-blue { fill: #99b0c1 }
    .moonlight { fill: #fd9900 }
    .card { fill: #f0ece6; fill-opacity: 1 }
    .edge { stroke: #8c8377; stroke-opacity: .52 }
    .shadow { fill: #8c8377; fill-opacity: .24 }
    .ink { fill: #2e2e2e }
    .muted { fill: #65615b }
    .accent, .lang0 { fill: #935900 }
    .lang1 { fill: #4a5f70 }
    .lang2 { fill: #4d6544 }
    .lang3 { fill: #80516a }
    .lang4 { fill: #80521d }
    .day0 { fill: #8c8377; fill-opacity: .32 }
    .day1 { fill: #f3cb8e; fill-opacity: 1 }
    .day2 { fill: #fd9900; fill-opacity: 1 }
    .day3 { fill: #935900 }
    .day4 { fill: #241b10 }
  }`;

const counts = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const escape = Bun.escapeHTML;

function spread(index: number, count: number, space: number) {
  return Math.round((index * space) / Math.max(1, count - 1));
}

// Two square steps on each corner, shared by the canvas and project panels.
function pixelFrame(width: number, height: number, step: number) {
  const cut = step * 2;
  return `M${cut} 0H${width - cut}v${step}h${step}v${step}h${step}V${height - cut}h-${step}v${step}h-${step}v${step}H${cut}v-${step}H${step}v-${step}H0V${cut}h${step}V${step}h${step}Z`;
}

function cardFrame(id: string, width: number, height: number) {
  return `<defs>
    <path id="${id}-outline" d="${pixelFrame(width - 2, height - 2, 6)}"/>
    <g id="${id}" transform="translate(1 1)">
      <use xlink:href="#${id}-outline" y="4" class="shadow"/>
      <use xlink:href="#${id}-outline" class="surface"/>
      <use xlink:href="#${id}-outline" class="card edge" stroke-width="2"/>
    </g>
  </defs>`;
}

function hero({ total_repos, total_stars, total_followers }: Profile["hero"]) {
  const stat = (
    x: number,
    icon: string,
    value: number,
    label: string,
  ) => `<g transform="translate(${x} 244)">
      <use xlink:href="#${icon}" transform="scale(2)" class="accent"/>
      <text x="30" y="17" font-size="18"><tspan font-weight="700" class="ink">${counts.format(value)}</tspan> ${label}</text>
    </g>`;

  return `${header}
  <g class="ink" transform="translate(48 52) scale(6.5)" aria-label="Ly-sec">
    <path d="M0 0h2v7h5v2H0Z"/>
    <path d="M8 3h2v4h3V3h2v7h-1v1H9V9h4V8H9V7H8Z"/>
    <path fill="#fd9900" d="M17 5h4v2h-4Z"/>
    <path d="M24 3h5v1h-4v1h3v1h1v2h-1v1h-5V8h4V7h-3V6h-1V4h1Z"/>
    <path fill-rule="evenodd" d="M32 3h4v1h1v3h-4v1h4v1h-5V8h-1V4h1zm1 1v2h2V4Z"/>
    <path d="M40 3h4v1h1v1h-2V4h-2v4h2V7h2v1h-1v1h-4V8h-1V4h1Z"/>
  </g>
  <g class="ink" font-size="23">
    ${intro.map((line, i) => `<text x="48" y="${174 + i * 33}">${escape(line)}</text>`).join("\n    ")}
  </g>
  <g class="muted">
    ${stat(48, "book", total_repos, "repos")}
    ${stat(175, "star", total_stars, "stars")}
    ${stat(312, "people", total_followers, "followers")}
  </g>`;
}

function stack(tools: string[]) {
  return tools
    .map((name, i) => {
      const logo = name === "C++" ? "Cpp" : name;
      const x = 70 + spread(i, tools.length, 780);
      return `<g transform="translate(${x} 342)">
      <use xlink:href="#tool-${escape(logo)}" transform="scale(2)"/>
      <text x="42" y="23" font-size="19" font-weight="600" class="ink">${escape(name)}</text>
    </g>`;
    })
    .join("\n");
}

type Project = Profile["pinned"][number];
type Languages = Profile["chronicle"]["languages"];

function description(repo: Project) {
  return repo.description?.trim() || repo.topic;
}

// SVG text doesn't wrap. Estimate advance widths in em, leaving room for
// differences between Jersey 10 and the fallback fonts used by some viewers.
function textWidth(text: string) {
  return Array.from(text).reduce((sum, char) => {
    if (/[ ilI.,'!:|]/.test(char)) return sum + 0.3;
    if (/[ftjr-]/.test(char)) return sum + 0.4;
    if (/[mMwW@]/.test(char)) return sum + 0.94;
    if (/[A-Z]/.test(char)) return sum + 0.74;
    return sum + 0.6;
  }, 0);
}

function wrapDescription(text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line && textWidth(line + " " + word) > maxWidth) {
      lines.push(line);
      line = "";
    }
    if (line) line += " ";
    for (const char of word) {
      if (textWidth(line + char) > maxWidth) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
  }
  // Avoid leaving a single short word on the last line.
  if (lines.length && textWidth(line) < maxWidth / 3) {
    const previous = lines[lines.length - 1].split(" ");
    const ending = [...previous.slice(-2), line].join(" ");
    if (previous.length > 3 && textWidth(ending) <= maxWidth) {
      lines[lines.length - 1] = previous.slice(0, -2).join(" ");
      line = ending;
    }
  }
  lines.push(line);
  return lines;
}

function projects(pinned: Project[], languages: Languages) {
  const gap = 16;
  const cardWidth = (contentWidth - gap) / 2;
  const padding = 24;
  const fontSize = 17;
  const lineHeight = 23;
  const cards = pinned.map((repo) => ({
    repo,
    lines: wrapDescription(
      description(repo),
      (cardWidth - 2 * padding) / fontSize,
    ),
  }));
  // Use the longest description to size every card, including future refreshes.
  const maxLines = Math.max(1, ...cards.map(({ lines }) => lines.length));
  const cardHeight = 126 + maxLines * lineHeight;
  const height = Math.ceil(cards.length / 2) * (cardHeight + gap);
  const svg = cards
    .map(({ repo, lines }, i) => {
      const language = languages.findIndex(
        ({ name }) => name === repo.language,
      );
      const x = margin + (i % 2) * (cardWidth + gap);
      const y = projectTop + Math.floor(i / 2) * (cardHeight + gap);
      const icon = ["noctalia", "umbriel", "luciole", "nixos"].includes(
        repo.title,
      )
        ? repo.title
        : "book";
      return `<g transform="translate(${x} ${y})">
      <use xlink:href="#project-card"/>
      <use xlink:href="#${icon}" transform="translate(22 16) scale(2)" class="accent"/>
      <text x="86" y="48" class="ink" font-size="22" font-weight="700" letter-spacing="-.5">${escape(repo.title)}</text>
      <use xlink:href="#star" class="accent" transform="translate(366 32) scale(2)"/>
      <text x="394" y="48" font-size="16" class="muted">${counts.format(repo.stars)}</text>
      <text class="muted" font-size="${fontSize}">${lines.map((line, j) => `<tspan x="${padding}" y="${92 + j * lineHeight}">${escape(line)}</tspan>`).join(" ")}</text>
      <g transform="translate(${padding} ${cardHeight - 22})">
        <use xlink:href="#gem" y="-12" class="${language < 0 ? "muted" : "lang" + language}"/>
        <text x="20" font-size="16" class="ink">${escape(repo.language)}</text>
      </g>
    </g>`;
    })
    .join("\n");
  const frame = cardFrame("project-card", cardWidth, cardHeight);
  return { svg: frame + "\n  " + svg, height };
}

function languages(items: Languages, y: number) {
  // Two percentage points per block, with a shorter last block for odd shares.
  const gap = 4;
  const languageGap = 4;
  const slant = 12;
  const blocks = items.reduce(
    (sum, { percent }) => sum + Math.ceil(percent / 2),
    0,
  );
  const spacing = gap * (blocks - 1) + languageGap * (items.length - 1);
  const unit = (contentWidth - slant - spacing) / 100;
  let point = 0;
  let x = margin;
  return items
    .map(({ name, percent }, i) => {
      let pixels = "";
      for (let j = 0; j < percent; j += 2) {
        const start = Math.round(point * unit);
        point += Math.min(2, percent - j);
        const width = Math.round(point * unit) - start;
        pixels += `M${x + slant} ${y}h${width}v3h-3v3h-3v3h-3v3h-3v3h-${width}v-3h3v-3h3v-3h3v-3h3Z`;
        x += width + gap;
      }
      x += languageGap;
      const labelWidth = Math.max(100, name.length * 11 + 78);
      const labelX = Math.min(
        spread(i, items.length, 828),
        contentWidth - labelWidth,
      );
      return `<path class="lang${i}" d="${pixels}"/>
    <g transform="translate(${margin + labelX} ${y + 50})">
      <path d="M6 -12h8v4h-3v4h-3v4h-8v-4h3v-4h3Z" class="lang${i}"/>
      <text x="21" font-size="18" font-weight="600" class="ink">${escape(name)}<tspan dx="9" class="muted" font-weight="400">${Number(percent)}%</tspan></text>
    </g>`;
    })
    .join("\n");
}

const calendarHeight = 202;

function contributions(calendar: Profile["chronicle"]["calendar"], y: number) {
  const { total, weeks } = calendar;
  const label = `${total.toLocaleString("en-US")} contributions in the last year`;
  const padding = 24;
  const gridWidth = contentWidth - 2 * padding;

  const pitch = 17;
  const cell = (x: number, y: number) =>
    `M${x + 2} ${y}h9v2h2v9h-2v2h-9v-2h-2v-9h2Z`;

  // Combine days of each intensity into a single path, skipping missing dates.
  const paths = ["", "", "", "", ""];
  weeks.forEach((week, i) => {
    const x = spread(i, weeks.length, gridWidth - 13);
    week.forEach((level, weekday) => {
      if (level != null) paths[level] += cell(x, weekday * pitch);
    });
  });

  return `<g transform="translate(${margin} ${y})">
    ${cardFrame("calendar-card", contentWidth, calendarHeight)}
    <use xlink:href="#calendar-card"/>
    <g transform="translate(${padding} 42)">
      <use xlink:href="#calendar" class="accent" transform="translate(0 -21) scale(2)"/>
      <text class="ink" x="37" font-size="25" letter-spacing="-.6">${label}</text>
      <g class="muted" font-size="16" transform="translate(${gridWidth - 132} -3)">
        <text x="-10" text-anchor="end">Less</text>
        ${paths.map((_, i) => `<path class="day${i}" d="${cell(i * pitch, -13)}"/>`).join("\n        ")}
        <text x="132" text-anchor="end">More</text>
      </g>
    </g>
    <g transform="translate(${padding} 62)">
      ${paths.map((path, i) => path && `<path class="day${i}" d="${path}"/>`).join("\n      ")}
    </g>
  </g>`;
}

export function renderProfile(data: Profile) {
  const pinned = data.pinned.slice(0, 4);
  const items = data.chronicle.languages.slice(0, 5);
  const grid = projects(pinned, items);
  const y = projectTop + grid.height + 46;
  const calendar = data.chronicle.calendar;
  const calendarTop = y + 110;
  const height = calendar?.weeks.length
    ? calendarTop + calendarHeight + margin
    : y + 120;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1024" height="${height}" viewBox="0 0 1024 ${height}" role="img" aria-labelledby="title description">
  <title id="title">Ly-sec</title>
  <desc id="description">${escape(intro.join(" "))} — Alan Kay. ${escape(pinned.map((repo) => repo.title + " — " + description(repo)).join(" "))}${calendar?.weeks.length ? ` · ${calendar.total.toLocaleString("en-US")} contributions in the last year.` : ""}</desc>
  <metadata><![CDATA[${fontLicense.trim()}]]></metadata>
  <style>
    @font-face {
      font-family: "Jersey 10";
      src: url("data:font/woff2;base64,${fontData}") format("woff2");
      size-adjust: 142%;
    }
    text { font-family: "Jersey 10", Inter, Arial, sans-serif; font-synthesis: none }
    ${colors.trim()}
  </style>
  <clipPath id="frame"><path d="${pixelFrame(1024, height, 8)}"/></clipPath>
  ${icons}
  <g clip-path="url(#frame)" shape-rendering="crispEdges">
    <rect class="surface" width="1024" height="${height}"/>
    ${hero(data.hero)}
    ${stack(data.chronicle.stack)}
    <path stroke="#656565" stroke-width="2" stroke-opacity=".4" d="M48 397H976"/>
    <use xlink:href="#pin" class="accent" transform="translate(48 430) scale(2)"/>
    <text class="ink" x="85" y="451" font-size="25" font-weight="700" letter-spacing="-.6">Pinned projects</text>
    ${grid.svg}
    <use xlink:href="#bars" class="accent" transform="translate(48 ${y - 21}) scale(2)"/>
    <text class="ink" x="85" y="${y}" font-size="25" font-weight="700" letter-spacing="-.6">Languages</text>
    <text class="muted" x="976" y="${y}" text-anchor="end" font-size="16">By commits over the past year</text>
    ${languages(items, y + 26)}
    ${calendar?.weeks.length ? contributions(calendar, calendarTop) : ""}
  </g>
</svg>\n`;
}
