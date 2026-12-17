// Reads public GitHub data and saves it to profile/data/github.json
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const config = JSON.parse(fs.readFileSync(path.join(here, 'config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('No GITHUB_TOKEN found: skipping fetch. Cards will use sample data.');
  process.exit(0);
}

const query = `
query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    pullRequests { totalCount }
    issues { totalCount }
    contributionsCollection {
      totalCommitContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount weekday } }
      }
    }
    repositories(ownerAffiliations: OWNER, isFork: false, first: 100) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name } }
        }
      }
    }
  }
}`;

try {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-cards' },
    body: JSON.stringify({ query, variables: { login: config.username } })
  });
  const json = await res.json();
  const u = json?.data?.user;
  if (!u) throw new Error(JSON.stringify(json.errors || json));

  const langs = {};
  let stars = 0;
  for (const r of u.repositories.nodes) {
    stars += r.stargazerCount;
    for (const e of r.languages.edges) langs[e.node.name] = (langs[e.node.name] || 0) + e.size;
  }
  const cal = u.contributionsCollection.contributionCalendar;
  const data = {
    login: config.username,
    fetchedAt: new Date().toISOString(),
    followers: u.followers.totalCount,
    commits: u.contributionsCollection.totalCommitContributions,
    prs: u.pullRequests.totalCount,
    issues: u.issues.totalCount,
    stars,
    repos: u.repositories.totalCount,
    languages: Object.entries(langs).map(([name, size]) => ({ name, size })).sort((a, b) => b.size - a.size),
    calendar: {
      total: cal.totalContributions,
      weeks: cal.weeks.map(w => ({ days: w.contributionDays.map(d => ({ date: d.date, count: d.contributionCount, weekday: d.weekday })) }))
    }
  };
  fs.mkdirSync(path.join(here, 'data'), { recursive: true });
  fs.writeFileSync(path.join(here, 'data/github.json'), JSON.stringify(data));
  console.log('Saved profile/data/github.json');
} catch (err) {
  console.log('Fetch failed, cards will use the last data or sample data:', err.message);
}
