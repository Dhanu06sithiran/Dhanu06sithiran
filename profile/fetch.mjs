import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { percentsFromBytes } from "./lib/stats.mjs";

const profileDir = path.dirname(fileURLToPath(import.meta.url));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log("GITHUB_TOKEN is not set. Skipping GitHub fetch.");
  process.exit(0);
}

const config = JSON.parse(await readFile(path.join(profileDir, "config.json"), "utf8"));

async function graphql(query, variables = {}) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "User-Agent": "profile-cards",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });
  const payload = await response.json();
  if (!response.ok || payload.errors) {
    const message = payload.errors?.map((error) => error.message).join("; ") || `HTTP ${response.status}`;
    throw new Error(message);
  }
  return payload.data;
}

const identity = await graphql(
  `query($login: String!) { user(login: $login) { createdAt } }`,
  { login: config.username },
);
const created = new Date(identity.user.createdAt);
const now = new Date();
const startYear = created.getUTCFullYear();
const endYear = now.getUTCFullYear();

const yearFields = [];
for (let year = startYear; year <= endYear; year += 1) {
  const from = `${year}-01-01T00:00:00Z`;
  const to = year === endYear ? now.toISOString() : `${year}-12-31T00:00:00Z`;
  if (from < to) {
    yearFields.push(`
      y${year}: contributionsCollection(from: "${from}", to: "${to}") {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
      }
    `);
  }
  if (year !== endYear) {
    yearFields.push(`
      tail${year}: contributionsCollection(from: "${year}-12-31T00:00:00Z", to: "${year + 1}-01-01T00:00:00Z") {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
      }
    `);
  }
}

const data = await graphql(`
  query($login: String!) {
    user(login: $login) {
      followers { totalCount }
      ${yearFields.join("\n")}
      recent: contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
      }
      repositories(first: 100, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER) {
        pageInfo { hasNextPage endCursor }
        nodes {
          name
          description
          url
          stargazerCount
          isFork
          primaryLanguage { name color }
          repositoryTopics(first: 8) { nodes { topic { name } } }
          languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
            edges { size node { name color } }
          }
        }
      }
    }
  }
`, { login: config.username });

let nodes = data.user.repositories.nodes.filter(
  (repo) => !repo.isFork && repo.name.toLowerCase() !== config.username.toLowerCase(),
);
let page = data.user.repositories.pageInfo;
while (page.hasNextPage) {
  const next = await graphql(`
    query($login: String!, $cursor: String!) {
      user(login: $login) {
        repositories(first: 100, after: $cursor, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER) {
          pageInfo { hasNextPage endCursor }
          nodes {
            name
            description
            url
            stargazerCount
            isFork
            primaryLanguage { name color }
            repositoryTopics(first: 8) { nodes { topic { name } } }
            languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
              edges { size node { name color } }
            }
          }
        }
      }
    }
  `, { login: config.username, cursor: page.endCursor });
  nodes = nodes.concat(next.user.repositories.nodes.filter(
    (repo) => !repo.isFork && repo.name.toLowerCase() !== config.username.toLowerCase(),
  ));
  page = next.user.repositories.pageInfo;
}

const totals = { commits: 0, pullRequests: 0, issues: 0 };
for (const [key, value] of Object.entries(data.user)) {
  if (!value || typeof value.totalCommitContributions !== "number") continue;
  totals.commits += value.totalCommitContributions;
  totals.pullRequests += value.totalPullRequestContributions;
  totals.issues += value.totalIssueContributions;
}

const days = data.user.recent.contributionCalendar.weeks
  .flatMap((week) => week.contributionDays)
  .map((day) => ({ date: day.date, count: day.contributionCount }));

const languageBytes = new Map();
for (const repo of nodes) {
  for (const edge of repo.languages.edges) {
    const current = languageBytes.get(edge.node.name) || { name: edge.node.name, bytes: 0, color: edge.node.color };
    current.bytes += edge.size;
    current.color = current.color || edge.node.color;
    languageBytes.set(edge.node.name, current);
  }
}

const payload = {
  fetchedAt: now.toISOString(),
  source: "graphql",
  username: config.username,
  followers: data.user.followers.totalCount,
  commits: totals.commits,
  pullRequests: totals.pullRequests,
  issues: totals.issues,
  stars: nodes.reduce((sum, repo) => sum + repo.stargazerCount, 0),
  repos: nodes.length,
  totalContributions: data.user.recent.contributionCalendar.totalContributions,
  days,
  languages: percentsFromBytes([...languageBytes.values()]),
  repositories: nodes.map((repo) => ({
    name: repo.name,
    description: repo.description,
    url: repo.url,
    language: repo.primaryLanguage?.name || null,
    languageColor: repo.primaryLanguage?.color || null,
    topics: repo.repositoryTopics.nodes.map((topic) => topic.topic.name),
    stars: repo.stargazerCount,
  })),
};

const dataDir = path.join(profileDir, "data");
await mkdir(dataDir, { recursive: true });
await writeFile(path.join(dataDir, "github.json"), `${JSON.stringify(payload, null, 2)}\n`);
console.log(`Saved profile/data/github.json for ${config.username}.`);
