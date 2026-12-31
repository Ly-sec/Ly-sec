#!/usr/bin/env bun
import { file } from "bun";
import { config } from "./config";

const token = process.env.TOKEN || process.env.GITHUB_TOKEN;

const username = config.username;

const DAY_MS = 24 * 60 * 60 * 1000;
const now = new Date();
const currentYearEnd = now.toISOString();
const currentYearStart = new Date(now.getTime() - 364 * DAY_MS).toISOString();
const lastYearEnd = new Date(now.getTime() - 365 * DAY_MS).toISOString();
const lastYearStart = new Date(now.getTime() - 729 * DAY_MS).toISOString();

const pinnedReposQuery = config.pinned
  .map(
    (repo: any, index: number) => `
  repo${index}: repository(owner: ${repo.owner ? `"${repo.owner}"` : "$username"}, name: "${repo.name}") {
    name
    description
    stargazerCount
    primaryLanguage {
      name
      color
    }
    watchers {
      totalCount
    }
    url
  }
`,
  )
  .join("\n");

const query = `
  query($username: String!, $currentYearStart: DateTime!, $currentYearEnd: DateTime!, $lastYearStart: DateTime!, $lastYearEnd: DateTime!) {
    user(login: $username) {
      name
      bio
      followers {
        totalCount
      }
      issues(states: OPEN) {
        totalCount
      }
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: {field: STARGAZERS, direction: DESC}) {
        totalCount
        nodes {
          name
          stargazerCount
          primaryLanguage {
            name
            color
          }
          languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
      profile: contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              weekday
              contributionLevel
            }
          }
        }
      }
      currentYear: contributionsCollection(from: $currentYearStart, to: $currentYearEnd) {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              contributionCount
              date
              weekday
            }
          }
        }
        commitContributionsByRepository(maxRepositories: 100) {
          repository {
            name
            primaryLanguage {
              name
              color
            }
            languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
              edges {
                size
                node {
                  name
                  color
                }
              }
            }
          }
          contributions(first: 100) {
            nodes {
              occurredAt
              commitCount
            }
          }
        }
      }
      lastYear: contributionsCollection(from: $lastYearStart, to: $lastYearEnd) {
        contributionCalendar {
          totalContributions
        }
      }
    }
    ${pinnedReposQuery}
  }
`;

function getActivityType(language: string | null): string {
  if (!language) return "general development";
  const map: Record<string, string> = {
    Rust: "systems programming",
    Go: "backend services",
    TypeScript: "application development",
    JavaScript: "interactive interfaces",
    Python: "data processing",
    Lua: "configuration & scripting",
    Nix: "reproducible infrastructure",
    HTML: "structure & layout",
    CSS: "visual styling",
    "C++": "performance engineering",
    C: "low-level system logic",
    Shell: "automation scripts",
  };
  return map[language] || "coding activity";
}

async function fetchData(username: string) {
  if (!token) {
    throw new Error("GITHUB_TOKEN is missing!");
  }

  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      variables: {
        username,
        currentYearStart,
        currentYearEnd,
        lastYearStart,
        lastYearEnd,
      },
    }),
  });

  const data = await response.json();
  if (data.errors) {
    console.error("GraphQL Error:", JSON.stringify(data.errors, null, 2));
    process.exit(1);
  }
  return data.data;
}

const contributionLevels = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

type CalendarDay = {
  weekday: number;
  contributionLevel: keyof typeof contributionLevels;
};

// GitHub's profile calendar starts on Sunday, unlike the fixed stats window.
export function profileCalendar(calendar: {
  totalContributions: number;
  weeks: { contributionDays: CalendarDay[] }[];
}) {
  return {
    total: calendar.totalContributions,
    weeks: calendar.weeks.map(({ contributionDays }) => {
      const levels = Array<number | null>(7).fill(null);
      for (const day of contributionDays) {
        levels[day.weekday] = contributionLevels[day.contributionLevel];
      }
      return levels;
    }),
  };
}

export async function generateStats() {
  const data = await fetchData(username);
  const user = data.user;

  let totalStars = 0;
  user.repositories.nodes.forEach((repo: any) => {
    totalStars += repo.stargazerCount;
  });

  const hero = {
    total_repos: user.repositories.totalCount,
    total_stars: totalStars,
    total_followers: user.followers.totalCount,
    total_issues: user.issues.totalCount,
  };

  const pinned = config.pinned
    .map((configRepo, index) => {
      const repo = data[`repo${index}`];
      if (!repo) return null;
      return {
        title: repo.name,
        description: repo.description,
        language: configRepo.language || repo.primaryLanguage?.name || "N/A",
        language_color: repo.primaryLanguage?.color || "#ccc",
        stars: repo.stargazerCount,
        watches: repo.watchers.totalCount,
        url: repo.url,
        topic: configRepo.topic,
      };
    })
    .filter(Boolean);

  // Attribute each contribution to the repository's primary language. Splitting
  // commits by every file type in a repository makes incidental CSS, docs, and
  // generated files appear as primary work.
  const languageStats: Record<string, { weight: number; color: string }> = {};
  let totalWeight = 0;

  const addLanguageWeight = (
    name: string,
    color: string | null | undefined,
    weight: number,
  ) => {
    if (weight <= 0) return;
    if (!languageStats[name]) {
      languageStats[name] = { weight: 0, color: color || "#ccc" };
    }
    languageStats[name].weight += weight;
    totalWeight += weight;
  };

  if (user.currentYear.commitContributionsByRepository) {
    user.currentYear.commitContributionsByRepository.forEach(
      (repoContrib: any) => {
        const commits = (repoContrib.contributions?.nodes || []).reduce(
          (sum: number, node: any) => sum + (node.commitCount || 0),
          0,
        );
        if (commits <= 0) return;

        const primary = repoContrib.repository?.primaryLanguage;
        if (primary?.name) {
          addLanguageWeight(primary.name, primary.color, commits);
        }
      },
    );
  }

  // Fallback: owned-repository primary languages if contribution data is empty.
  if (totalWeight === 0) {
    user.repositories.nodes.forEach((repo: any) => {
      const primary = repo.primaryLanguage;
      if (primary?.name) {
        addLanguageWeight(primary.name, primary.color, 1);
      }
    });
  }

  const ranked = Object.entries(languageStats)
    .map(([name, { weight, color }]) => ({
      name,
      weight,
      color: color || "#ccc",
    }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5);

  const rankedWeight = ranked.reduce((sum, lang) => sum + lang.weight, 0);
  const languages = ranked.map((lang) => ({
    name: lang.name,
    percent:
      rankedWeight > 0 ? Math.round((lang.weight / rankedWeight) * 100) : 0,
    color: lang.color,
  }));

  // Fix rounding so the bars sum to 100
  const percentSum = languages.reduce((sum, lang) => sum + lang.percent, 0);
  if (languages.length > 0 && percentSum !== 100) {
    languages[0].percent += 100 - percentSum;
  }

  const mostUsedLanguage = languages.length > 0 ? languages[0] : null;

  const currentCalendar = user.currentYear.contributionCalendar;
  const lastYearTotal = user.lastYear.contributionCalendar.totalContributions;
  const currentTotal = currentCalendar.totalContributions;

  let growth = "0%";
  if (lastYearTotal > 0) {
    const raw = ((currentTotal - lastYearTotal) / lastYearTotal) * 100;
    if (raw > 500) {
      growth = (raw / 100).toFixed(1) + "x Growth";
    } else {
      growth = (raw > 0 ? "+" : "") + raw.toFixed(1) + "%";
    }
  }

  const days = currentCalendar.weeks.flatMap((w: any) => w.contributionDays);

  const todayStr = new Date().toISOString().split("T")[0];
  let todayIndex = days.findIndex((d: any) => d.date === todayStr);
  if (todayIndex === -1) todayIndex = days.length - 1;

  let currentStreak = 0;
  for (let i = todayIndex; i >= 0; i--) {
    if (days[i].contributionCount > 0) {
      currentStreak++;
    } else if (i === todayIndex && days[i].contributionCount === 0) {
      continue;
    } else {
      break;
    }
  }

  let peakDay = { date: "", contributionCount: 0 };
  const sortedDays = [...days].sort(
    (a: any, b: any) => b.contributionCount - a.contributionCount,
  );
  if (sortedDays.length > 0) {
    peakDay = sortedDays[0];
  }

  const top3Days = sortedDays.slice(0, 3).map((d: any) => ({
    date: new Date(d.date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
    count: d.contributionCount,
  }));

  const currentDate = new Date();
  const currentMonthIdx = currentDate.getMonth();
  const currentYear = currentDate.getFullYear();
  const currentDays = days.filter(
    (d: any) => {
      const date = new Date(d.date);
      return (
        date.getMonth() === currentMonthIdx && date.getFullYear() === currentYear
      );
    },
  );

  const dayCounts: Record<number, number> = {
    0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0,
  };
  currentDays.forEach((d: any) => {
    dayCounts[d.weekday] += d.contributionCount;
  });

  const daysOfWeek = [
    "Sunday", "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday",
  ];
  let bestDay = daysOfWeek[new Date().getDay()];
  let maxCount = -1;
  Object.keys(dayCounts).forEach((key) => {
    const dayIdx = Number(key);
    if (dayCounts[dayIdx] > maxCount) {
      maxCount = dayCounts[dayIdx];
      bestDay = daysOfWeek[dayIdx];
    }
  });

  const repoCounts: Record<string, number> = {};
  const repoLanguages: Record<string, string> = {};
  if (user.currentYear.commitContributionsByRepository) {
    user.currentYear.commitContributionsByRepository.forEach(
      (repoContrib: any) => {
        const repoName = repoContrib.repository.name;
        const lang = repoContrib.repository.primaryLanguage?.name || null;
        if (lang) repoLanguages[repoName] = lang;

        repoContrib.contributions.nodes.forEach((node: any) => {
          const date = new Date(node.occurredAt);
          if (
            date.getMonth() === currentMonthIdx &&
            date.getFullYear() === currentYear
          ) {
            repoCounts[repoName] =
              (repoCounts[repoName] || 0) + node.commitCount;
          }
        });
      },
    );
  }

  const focusSorted = Object.entries(repoCounts).sort((a, b) => b[1] - a[1]);
  const monthlyFocus = focusSorted.length > 0 ? focusSorted[0][0] : "Research";

  let monthlyFocusHtml = "Structuring <b>ideas</b> into reality.";
  if (focusSorted.length > 0) {
    const topRepo = focusSorted[0][0];
    const topLang = repoLanguages[topRepo] || "Code";
    const monthName = new Date().toLocaleString("default", { month: "long" });

    monthlyFocusHtml = `${monthName}'s orbit centers on <span class="text-accent tracking-wide">${topRepo}</span>, with <span class="text-accent tracking-wide">${topLang}</span> as the dominant dialect.`;
  }

  const chronicle = {
    calendar: profileCalendar(user.profile.contributionCalendar),
    total_contribution_volume: currentTotal,
    growth_percentage: growth,
    most_used_language: mostUsedLanguage,
    current_streak: currentStreak,
    peak_activity_day: {
      date: new Date(peakDay.date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      count: peakDay.contributionCount,
    },
    top_activities: top3Days,
    monthly_focus: monthlyFocus,
    monthly_focus_html: monthlyFocusHtml,
    most_productive_day: bestDay,
    languages: languages,
    stack: config.chronicle.stack,
    stats: {
      timeline: days.map((d: any) => ({
        date: d.date,
        count: d.contributionCount,
      })),
    },
  };

  return {
    hero,
    pinned,
    chronicle,
    config,
  };
}

if (import.meta.main) {
  const output = await generateStats();
  const jsonOutput = JSON.stringify(output, null, 2);
  await Bun.write("./data.json", jsonOutput);
  console.log(jsonOutput);
}
