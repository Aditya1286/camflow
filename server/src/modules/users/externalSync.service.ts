import axios from 'axios';
import { UserModel } from './model.js';
import { ContributionRecordModel } from '../github/contributionRecord.model.js';
import { NotFoundError } from '../../utils/errors.js';
import { sanitizeUser } from '../auth/service.js';

function extractGitHubUsername(urlOrHandle?: string): string | null {
  if (!urlOrHandle) return null;
  const trimmed = urlOrHandle.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  if (!trimmed.includes('/')) return trimmed;
  const match = trimmed.match(/github\.com\/([A-Za-z0-9-]+)/i);
  return match ? match[1] : null;
}

function extractLeetCodeUsername(urlOrHandle?: string): string | null {
  if (!urlOrHandle) return null;
  const trimmed = urlOrHandle.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  if (!trimmed.includes('/')) return trimmed;
  const match = trimmed.match(/leetcode\.com\/(?:u\/)?([A-Za-z0-9_-]+)/i);
  return match ? match[1] : null;
}

export async function syncExternalCodingProfiles(userId: string) {
  const user = await UserModel.findById(userId);
  if (!user) throw new NotFoundError('User not found');

  const syncReport: {
    github: { synced: boolean; username?: string; error?: string };
    leetcode: { synced: boolean; username?: string; error?: string };
  } = {
    github: { synced: false },
    leetcode: { synced: false },
  };

  const badgesSet = new Set<string>(user.codingStats?.badges ?? []);

  // 1. Fetch real GitHub public profile, repos, and recent push commits
  const ghUsername = extractGitHubUsername(user.githubUrl);
  if (ghUsername) {
    syncReport.github.username = ghUsername;
    try {
      const headers = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'CampusFlow-App',
      };
      const [userRes, reposRes, eventsRes, dbContribs] = await Promise.all([
        axios.get<{ public_repos: number; followers: number }>(
          `https://api.github.com/users/${encodeURIComponent(ghUsername)}`,
          { headers, timeout: 10000 },
        ),
        axios.get<Array<{ language: string | null }>>(
          `https://api.github.com/users/${encodeURIComponent(ghUsername)}/repos?per_page=100&sort=updated`,
          { headers, timeout: 10000 },
        ),
        axios
          .get<
            Array<{
              type: string;
              payload?: { size?: number; commits?: Array<unknown> };
            }>
          >(
            `https://api.github.com/users/${encodeURIComponent(ghUsername)}/events/public?per_page=100`,
            { headers, timeout: 10000 },
          )
          .catch(() => ({ data: [] })),
        ContributionRecordModel.find({ userId }).lean(),
      ]);

      const pushCommits = eventsRes.data
        .filter((ev) => ev.type === 'PushEvent')
        .reduce((sum, ev) => sum + (ev.payload?.size ?? ev.payload?.commits?.length ?? 0), 0);

      const dbCommits = dbContribs.reduce((sum, c) => sum + c.commitsCount, 0);

      const langCounts = new Map<string, number>();
      for (const r of reposRes.data) {
        if (r.language) {
          langCounts.set(r.language, (langCounts.get(r.language) ?? 0) + 1);
        }
      }
      const topLanguages = Array.from(langCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([lang]) => lang);

      user.codingStats.publicRepos = userRes.data.public_repos ?? 0;
      user.codingStats.githubFollowers = userRes.data.followers ?? 0;
      user.codingStats.totalCommits = Math.max(pushCommits, dbCommits);
      user.codingStats.topLanguages = topLanguages;
      syncReport.github.synced = true;
    } catch (err) {
      syncReport.github.error = axios.isAxiosError(err)
        ? `GitHub API returned ${err.response?.status ?? 'network error'}`
        : 'Failed to fetch GitHub profile';
    }
  } else {
    syncReport.github.error = 'No GitHub URL configured';
  }

  // 2. Fetch real LeetCode stats via official GraphQL endpoint
  const lcUsername = extractLeetCodeUsername(user.leetcodeUrl);
  if (lcUsername) {
    syncReport.leetcode.username = lcUsername;
    try {
      const lcQuery = `
        query userPublicProfile($username: String!) {
          matchedUser(username: $username) {
            username
            badges {
              displayName
            }
            userCalendar {
              streak
              totalActiveDays
            }
            submitStats {
              acSubmissionNum {
                difficulty
                count
              }
            }
          }
          userContestRanking(username: $username) {
            attendedContestsCount
            rating
          }
        }
      `;

      const lcRes = await axios.post<{
        data?: {
          matchedUser?: {
            badges?: Array<{ displayName: string }>;
            userCalendar?: { streak?: number; totalActiveDays?: number };
            submitStats?: {
              acSubmissionNum?: Array<{ difficulty: string; count: number }>;
            };
          } | null;
          userContestRanking?: {
            attendedContestsCount?: number;
            rating?: number;
          } | null;
        };
      }>(
        'https://leetcode.com/graphql',
        { query: lcQuery, variables: { username: lcUsername } },
        {
          headers: {
            'Content-Type': 'application/json',
            Referer: 'https://leetcode.com',
            'User-Agent': 'CampusFlow-App',
          },
          timeout: 12000,
        },
      );

      const matched = lcRes.data?.data?.matchedUser;
      if (!matched) {
        syncReport.leetcode.error = `LeetCode user "${lcUsername}" not found`;
      } else {
        const acList = matched.submitStats?.acSubmissionNum ?? [];
        const getCount = (diff: string) =>
          acList.find((x) => x.difficulty === diff)?.count ?? 0;

        user.codingStats.totalQuestions = getCount('All');
        user.codingStats.easySolved = getCount('Easy');
        user.codingStats.mediumSolved = getCount('Medium');
        user.codingStats.hardSolved = getCount('Hard');

        if (matched.userCalendar) {
          user.codingStats.activeDays = matched.userCalendar.totalActiveDays ?? 0;
          user.codingStats.maxStreak = matched.userCalendar.streak ?? 0;
          user.codingStats.currentStreak = matched.userCalendar.streak ?? 0;
        }

        const ranking = lcRes.data?.data?.userContestRanking;
        if (ranking) {
          user.codingStats.contestsAttended = ranking.attendedContestsCount ?? 0;
          user.codingStats.rating = Math.round(ranking.rating ?? 0);
        }

        for (const b of matched.badges ?? []) {
          if (b.displayName) badgesSet.add(b.displayName);
        }

        syncReport.leetcode.synced = true;
      }
    } catch (err) {
      syncReport.leetcode.error = axios.isAxiosError(err)
        ? `LeetCode API returned ${err.response?.status ?? 'network error'}`
        : 'Failed to fetch LeetCode profile';
    }
  } else {
    syncReport.leetcode.error = 'No LeetCode URL configured';
  }

  user.codingStats.badges = Array.from(badgesSet);
  user.codingStats.lastSyncedAt = new Date();
  await user.save();

  return {
    user: sanitizeUser(user),
    syncReport,
  };
}
