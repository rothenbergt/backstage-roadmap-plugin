import {
  NewComment,
  Comment,
  NewFeature,
  Feature,
  FeatureStatus,
  replaceUserMentions,
} from '@rothenbergt/backstage-plugin-roadmap-common';
import { RoadmapDatasource } from '../types';
import { NotFoundError, ServiceUnavailableError } from '@backstage/errors';
import { CacheService, LoggerService } from '@backstage/backend-plugin-api';
import { GitlabConfig } from '../types';
import { parseEntityRef } from '@backstage/catalog-model';

const ROADMAP_LABEL = 'roadmap';
const ROADMAP_SCOPE_LABEL = `${ROADMAP_LABEL}::`;
const STATUS_LABELS = Object.values(FeatureStatus).map(
  status => `${ROADMAP_SCOPE_LABEL}${status}`,
);
const PAGINATION = 'per_page=100';

// Markers persist the full Backstage entity ref (user:default/alice) so
// namespaces are preserved. Legacy markers hold a bare username and are
// still parsed for backward compatibility.
const AUTHOR_TAG_RE = /^<!-- author:(\S+) -->\n/;
const ISSUE_AUTHOR_TAG_RE = /^<!-- backstage-author:(\S+) -->\n/;
const VOTE_TAG_RE = /^<!-- vote:(\S+) -->$/;

interface GitLabIssue {
  id: number;
  iid: number;
  project_id?: number;
  title: string;
  description?: string;
  labels?: string[];
  upvotes?: number;
  author?: { username: string };
  created_at: string;
  updated_at: string;
}

interface GitLabNote {
  id: number;
  body?: string;
  system?: boolean;
  author?: { username: string };
  created_at: string;
  updated_at: string;
}

// GitLab reads `@user` as one of its own accounts and would ping it, so
// mentions are stored as inline code there and turned back when read. The
// hidden marker tells them apart from code a user typed themselves.
const GITLAB_MENTION_MARKER = '<!-- mention -->';
const GITLAB_MENTION_RE = new RegExp(
  `\`(@user:[^\`\\s]+)\`${GITLAB_MENTION_MARKER}`,
  'g',
);

function escapeMentionsForGitLab(text: string): string {
  return replaceUserMentions(
    text,
    ref => `\`@${ref}\`${GITLAB_MENTION_MARKER}`,
  );
}

function restoreMentionsFromGitLab(text: string): string {
  return text.replace(GITLAB_MENTION_RE, '$1');
}

function formatStatusAsGitLabLabel(status: FeatureStatus): string {
  return `${ROADMAP_SCOPE_LABEL}${status}`;
}

function extractStatusFromLabels(labels: string[]): FeatureStatus {
  const match = labels.find(l => STATUS_LABELS.includes(l));
  if (!match) return FeatureStatus.Suggested;
  return match.replace(ROADMAP_SCOPE_LABEL, '') as FeatureStatus;
}

function replaceStatusLabels(
  labels: string[],
  newStatus: FeatureStatus,
): string[] {
  const cleaned = labels.filter(l => !STATUS_LABELS.includes(l));
  if (!cleaned.includes(ROADMAP_LABEL)) cleaned.push(ROADMAP_LABEL);
  cleaned.push(formatStatusAsGitLabLabel(newStatus));
  return cleaned;
}

/** GitLab already returns ISO 8601; normalize the representation to UTC. */
function toIsoUtc(isoDate: string): string {
  const parsed = new Date(isoDate);
  return Number.isNaN(parsed.getTime()) ? isoDate : parsed.toISOString();
}

function mapGitLabIssueToFeature(
  issue: GitLabIssue,
  voteCount?: number,
): Feature {
  const rawDescription = issue.description ?? '';
  const authorMatch = rawDescription.match(ISSUE_AUTHOR_TAG_RE);
  return {
    id: String(issue.id),
    title: issue.title,
    description: restoreMentionsFromGitLab(
      authorMatch
        ? rawDescription.replace(ISSUE_AUTHOR_TAG_RE, '')
        : rawDescription,
    ),
    status: extractStatusFromLabels(issue.labels ?? []),
    votes: voteCount ?? issue.upvotes ?? 0,
    // Issues created by this plugin carry the real Backstage author in a
    // hidden tag because the GitLab issue author is just the API token owner.
    // External issues fall back to the GitLab username.
    author: authorMatch ? authorMatch[1] : issue.author?.username ?? '',
    createdAt: toIsoUtc(issue.created_at),
    updatedAt: toIsoUtc(issue.updated_at),
  };
}

function mapGitLabNoteToComment(note: GitLabNote, featureId: string): Comment {
  const body = note.body ?? '';
  const authorMatch = body.match(AUTHOR_TAG_RE);
  return {
    id: String(note.id),
    author: authorMatch ? authorMatch[1] : note.author?.username ?? '',
    featureId,
    text: restoreMentionsFromGitLab(
      authorMatch ? body.replace(AUTHOR_TAG_RE, '') : body,
    ),
    createdAt: toIsoUtc(note.created_at),
    updatedAt: toIsoUtc(note.updated_at),
  };
}

function isHiddenVoteMarker(body: string): boolean {
  return VOTE_TAG_RE.test(body?.trim());
}

function isUserComment(note: GitLabNote): boolean {
  return !note.system && !isHiddenVoteMarker(note.body ?? '');
}

function sanitizeLog(value: string): string {
  return value.replace(/[\r\n]/g, '');
}

function parseUsernameFromEntityRef(userEntityRef: string): string {
  const entity = parseEntityRef(userEntityRef);
  return entity.name;
}

function buildAuthorTaggedBody(authorRef: string, text: string): string {
  return `<!-- author:${authorRef} -->\n${escapeMentionsForGitLab(text)}`;
}

function buildVoteMarker(voterRef: string): string {
  return `<!-- vote:${voterRef} -->`;
}

function buildIssueAuthorTaggedDescription(
  authorRef: string,
  description: string,
): string {
  return `<!-- backstage-author:${authorRef} -->\n${escapeMentionsForGitLab(
    description,
  )}`;
}

function convertIssuesToFeatures(
  issues: GitLabIssue[],
  voteCounts?: Record<string, number>,
): Feature[] {
  return issues.map(issue =>
    mapGitLabIssueToFeature(issue, voteCounts?.[String(issue.id)]),
  );
}

function convertNotesToComments(
  notes: GitLabNote[],
  featureId: string,
): Comment[] {
  return notes.map(n => mapGitLabNoteToComment(n, featureId));
}

function filterUserComments(notes: GitLabNote[]): GitLabNote[] {
  return notes.filter(isUserComment);
}

function buildCommentBody(comment: NewComment): string {
  return comment.author
    ? buildAuthorTaggedBody(comment.author, comment.text)
    : escapeMentionsForGitLab(comment.text);
}

function buildNewRoadmapIssuePayload(
  feature: NewFeature & { author: string },
): string {
  return JSON.stringify({
    title: feature.title,
    description: buildIssueAuthorTaggedDescription(
      feature.author,
      feature.description,
    ),
    labels: `${ROADMAP_LABEL},${formatStatusAsGitLabLabel(
      FeatureStatus.Suggested,
    )}`,
  });
}

const VOTE_CACHE_TTL_MS = 30_000; // 30 seconds
const PROJECT_MAP_CACHE_TTL_MS = 300_000; // 5 minutes

function issueProjectCacheKey(issueId: string): string {
  return `roadmap:issue-project:${issueId}`;
}

function issueIidCacheKey(issueId: string): string {
  return `roadmap:issue-iid:${issueId}`;
}

function voteCacheKey(featureId: string): string {
  return `roadmap:votes:${featureId}`;
}

function voteMapToJson(map: Map<string, number[]>): Record<string, number[]> {
  return Object.fromEntries(map);
}

function jsonToVoteMap(json: Record<string, number[]>): Map<string, number[]> {
  return new Map(Object.entries(json));
}

/** The keys a voter's markers may be stored under, newest format first. */
function voterMarkerKeys(voterRef: string): string[] {
  const username = parseUsernameFromEntityRef(voterRef);
  return username === voterRef ? [voterRef] : [voterRef, username];
}

/**
 * Groups raw marker keys into logical voters. A legacy username-only marker
 * is folded into the canonical entity ref marker with the same name when
 * that mapping is unambiguous, so one person with markers in both formats
 * still counts as a single voter and unvotes cleanly.
 */
function normalizeVoters(
  markers: Map<string, number[]>,
): Map<string, number[]> {
  const refKeyByName = new Map<string, string>();
  for (const key of markers.keys()) {
    if (key.includes('/')) {
      const name = key.split('/').pop()!;
      // An empty value marks an ambiguous name that must not be folded
      refKeyByName.set(name, refKeyByName.has(name) ? '' : key);
    }
  }
  const logical = new Map<string, number[]>();
  for (const [key, ids] of markers) {
    const target = key.includes('/') ? key : refKeyByName.get(key) || key;
    logical.set(target, [...(logical.get(target) ?? []), ...ids]);
  }
  return logical;
}

export class RoadmapGitlabClient implements RoadmapDatasource {
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly projectId?: string;
  private readonly groupId?: string;
  private readonly defaultProjectId?: string;
  private readonly logger: LoggerService;
  private readonly cache: CacheService;

  private async getCachedVotes(
    featureId: string,
  ): Promise<Map<string, number[]> | undefined> {
    const cached = await this.cache.get<Record<string, number[]>>(
      voteCacheKey(featureId),
    );
    return cached ? jsonToVoteMap(cached) : undefined;
  }

  private async setCachedVotes(
    featureId: string,
    data: Map<string, number[]>,
  ): Promise<void> {
    await this.cache.set(voteCacheKey(featureId), voteMapToJson(data), {
      ttl: VOTE_CACHE_TTL_MS,
    });
  }

  private async invalidateCachedVotes(featureId: string): Promise<void> {
    await this.cache.delete(voteCacheKey(featureId));
  }

  static create(options: {
    gitlab: GitlabConfig;
    logger: LoggerService;
    cache: CacheService;
  }): RoadmapGitlabClient {
    const { gitlab, logger, cache } = options;
    return new RoadmapGitlabClient(
      gitlab.apiBaseUrl,
      gitlab.token,
      logger,
      cache,
      gitlab.projectId,
      gitlab.groupId,
      gitlab.defaultProjectId,
    );
  }

  private constructor(
    baseUrl: string,
    token: string,
    logger: LoggerService,
    cache: CacheService,
    projectId?: string,
    groupId?: string,
    defaultProjectId?: string,
  ) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.token = token;
    this.projectId = projectId ? encodeURIComponent(projectId) : undefined;
    this.groupId = groupId ? encodeURIComponent(groupId) : undefined;
    this.defaultProjectId = defaultProjectId
      ? encodeURIComponent(defaultProjectId)
      : undefined;
    this.logger = logger;
    this.cache = cache;
  }

  private get isGroupMode(): boolean {
    return !!this.groupId;
  }

  private projectApiUrl(path: string, projectId?: string): string {
    const pid = projectId ?? this.projectId;
    if (!pid) {
      throw new Error('projectId is required for this operation');
    }
    return `${this.baseUrl}/projects/${pid}${path}`;
  }

  private groupApiUrl(path: string): string {
    return `${this.baseUrl}/groups/${this.groupId}${path}`;
  }

  /**
   * Resolves the encoded project ID for a given issue id.
   * In project mode, returns the configured projectId.
   * In group mode, looks up the cached mapping from group issue responses.
   */
  private async resolveProjectId(issueId: string): Promise<string> {
    if (!this.isGroupMode) return this.projectId!;
    const pid = await this.cache.get<string>(issueProjectCacheKey(issueId));
    if (!pid) {
      throw new NotFoundError(
        `No cached project mapping for issue ${issueId}. Fetch all features first.`,
      );
    }
    return pid;
  }

  /**
   * Resolves the project-scoped iid for a given global issue id.
   * Looks up the cached id→iid mapping.
   */
  private async resolveIid(issueId: string): Promise<string> {
    const iid = await this.cache.get<string>(issueIidCacheKey(issueId));
    if (!iid) {
      throw new NotFoundError(
        `No cached iid mapping for issue ${issueId}. Fetch all features first.`,
      );
    }
    return iid;
  }

  private async hasIssueProjectCached(issueId: string): Promise<boolean> {
    const iid = await this.cache.get<string>(issueIidCacheKey(issueId));
    if (!iid) return false;
    if (!this.isGroupMode) return true;
    const pid = await this.cache.get<string>(issueProjectCacheKey(issueId));
    return !!pid;
  }

  /** Caches the project_id and iid for issues returned from group-level queries. */
  private async cacheIssueMetadata(issues: GitLabIssue[]): Promise<void> {
    await Promise.all(
      issues.flatMap(issue => {
        const ops = [
          this.cache.set(
            issueIidCacheKey(String(issue.id)),
            String(issue.iid),
            { ttl: PROJECT_MAP_CACHE_TTL_MS },
          ),
        ];
        if (this.isGroupMode && issue.project_id) {
          ops.push(
            this.cache.set(
              issueProjectCacheKey(String(issue.id)),
              String(issue.project_id),
              { ttl: PROJECT_MAP_CACHE_TTL_MS },
            ),
          );
        }
        return ops;
      }),
    );
  }

  private authHeaders(): Record<string, string> {
    return {
      'PRIVATE-TOKEN': this.token,
      'Content-Type': 'application/json',
    };
  }

  private async ensureIssueProjectCached(featureId: string): Promise<void> {
    if (!(await this.hasIssueProjectCached(featureId))) {
      await this.fetchAllRoadmapIssues();
    }
  }

  private async callGitLabApi<T>(
    url: string,
    init?: { method?: string; body?: string },
  ): Promise<{ data: T; res: Response }> {
    const method = init?.method ?? 'GET';
    this.logger.debug(`GitLab API request: ${method} ${sanitizeLog(url)}`);
    const res = await fetch(url, { ...init, headers: this.authHeaders() });
    if (!res.ok) {
      const text = await res.text();
      this.logger.error(
        `GitLab API error: ${res.status} ${sanitizeLog(text)} (${sanitizeLog(
          url,
        )})`,
      );
      // Upstream failures are server-side problems, so they surface as 503
      // instead of blaming the caller with a 403 or 409
      if (res.status === 401)
        throw new ServiceUnavailableError(
          'GitLab API authentication failed because the configured token is missing or invalid',
        );
      if (res.status === 404) throw new NotFoundError(text);
      throw new ServiceUnavailableError(`GitLab API error: ${res.status}`);
    }
    if (res.status === 204 || res.headers.get('content-length') === '0') {
      return { data: undefined as T, res };
    }
    const data = (await res.json()) as T;
    return { data, res };
  }

  private async fetchAllPages<T>(url: string): Promise<T[]> {
    const results: T[] = [];
    let nextUrl: string | undefined = url;
    while (nextUrl) {
      const { data, res } = await this.callGitLabApi<T[]>(nextUrl);
      results.push(...data);
      const nextPage = res.headers.get('x-next-page');
      if (nextPage) {
        const parsed: URL = new URL(nextUrl);
        parsed.searchParams.set('page', nextPage);
        nextUrl = parsed.toString();
      } else {
        nextUrl = undefined;
      }
    }
    return results;
  }

  private async fetchAllRoadmapIssues(): Promise<GitLabIssue[]> {
    const issues = await this.fetchAllPages<GitLabIssue>(
      this.roadmapIssuesUrl('desc'),
    );
    await this.cacheIssueMetadata(issues);
    return issues;
  }

  private async fetchIssueById(id: string): Promise<GitLabIssue> {
    const pid = await this.resolveProjectId(id);
    const iid = await this.resolveIid(id);
    const { data } = await this.callGitLabApi<GitLabIssue>(
      this.projectApiUrl(`/issues/${iid}`, pid),
    );
    if (this.isGroupMode && data.project_id) {
      await this.cache.set(
        issueProjectCacheKey(String(data.id)),
        String(data.project_id),
        { ttl: PROJECT_MAP_CACHE_TTL_MS },
      );
    }
    await this.cache.set(issueIidCacheKey(String(data.id)), String(data.iid), {
      ttl: PROJECT_MAP_CACHE_TTL_MS,
    });
    return data;
  }

  private async createRoadmapIssue(
    feature: NewFeature & { author: string },
  ): Promise<GitLabIssue> {
    if (this.isGroupMode && !this.defaultProjectId) {
      throw new ServiceUnavailableError(
        'Creating features in group mode requires defaultProjectId to be configured',
      );
    }
    const pid = this.isGroupMode ? this.defaultProjectId : this.projectId;
    const { data } = await this.callGitLabApi<GitLabIssue>(
      this.projectApiUrl('/issues', pid),
      {
        method: 'POST',
        body: buildNewRoadmapIssuePayload(feature),
      },
    );
    return data;
  }

  private async updateIssueLabels(
    id: string,
    labels: string[],
  ): Promise<GitLabIssue> {
    const pid = await this.resolveProjectId(id);
    const iid = await this.resolveIid(id);
    const { data } = await this.callGitLabApi<GitLabIssue>(
      this.projectApiUrl(`/issues/${iid}`, pid),
      { method: 'PUT', body: JSON.stringify({ labels: labels.join(',') }) },
    );
    return data;
  }

  private async fetchIssueNotes(
    featureId: string,
    sort: 'asc' | 'desc' = 'desc',
  ): Promise<GitLabNote[]> {
    const pid = await this.resolveProjectId(featureId);
    const iid = await this.resolveIid(featureId);
    return this.fetchAllPages<GitLabNote>(
      this.projectApiUrl(
        `/issues/${iid}/notes?sort=${sort}&order_by=created_at&${PAGINATION}`,
        pid,
      ),
    );
  }

  private async collectVoteMarkersByUser(
    featureId: string,
  ): Promise<Map<string, number[]>> {
    const notes = await this.fetchIssueNotes(featureId, 'asc');
    // Every marker note is tracked (not just the latest) so an unvote can
    // clean up duplicates left behind by concurrent toggles
    const votesByUser = new Map<string, number[]>();
    for (const note of notes) {
      if (note.system) continue;
      const match = (note.body ?? '').trim().match(VOTE_TAG_RE);
      if (match) {
        const ids = votesByUser.get(match[1]) ?? [];
        ids.push(note.id);
        votesByUser.set(match[1], ids);
      }
    }
    // Collapse aliases once here so count, hasVoted, and toggle all see the
    // same logical voters
    return normalizeVoters(votesByUser);
  }

  private async deleteNote(featureId: string, noteId: number): Promise<void> {
    const pid = await this.resolveProjectId(featureId);
    const iid = await this.resolveIid(featureId);
    await this.callGitLabApi<void>(
      this.projectApiUrl(`/issues/${iid}/notes/${noteId}`, pid),
      { method: 'DELETE' },
    );
  }

  private async createNote(
    featureId: string,
    body: string,
  ): Promise<GitLabNote> {
    const pid = await this.resolveProjectId(featureId);
    const iid = await this.resolveIid(featureId);
    const { data } = await this.callGitLabApi<GitLabNote>(
      this.projectApiUrl(`/issues/${iid}/notes`, pid),
      { method: 'POST', body: JSON.stringify({ body }) },
    );
    return data;
  }

  private async ensureFeatureExists(featureId: string): Promise<void> {
    await this.ensureIssueProjectCached(featureId);
    await this.fetchIssueById(featureId);
  }

  private async removeVote(
    featureId: string,
    noteIds: number[],
    votesByUser: Map<string, number[]>,
    voterKeys: string[],
  ): Promise<void> {
    // Delete every marker the voter has, including duplicates from
    // concurrent toggles and legacy username-only markers
    for (const noteId of noteIds) {
      await this.deleteNote(featureId, noteId);
    }
    for (const key of voterKeys) {
      votesByUser.delete(key);
    }
  }

  private async addVote(
    featureId: string,
    votesByUser: Map<string, number[]>,
    voterRef: string,
  ): Promise<void> {
    const note = await this.createNote(featureId, buildVoteMarker(voterRef));
    votesByUser.set(voterRef, [note.id]);
  }

  private async getOrFetchVotes(
    featureId: string,
  ): Promise<Map<string, number[]>> {
    const cached = await this.getCachedVotes(featureId);
    if (cached) return cached;
    const votes = await this.collectVoteMarkersByUser(featureId);
    await this.setCachedVotes(featureId, votes);
    return votes;
  }

  private async collectAllVoteCounts(
    issues: GitLabIssue[],
  ): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    await Promise.all(
      issues.map(async issue => {
        const id = String(issue.id);
        const votes = await this.getOrFetchVotes(id);
        counts[id] = votes.size;
      }),
    );
    return counts;
  }

  private roadmapIssuesUrl(sort: 'asc' | 'desc' = 'desc'): string {
    const query = `/issues?labels=${ROADMAP_LABEL}&${PAGINATION}&order_by=created_at&sort=${sort}`;
    return this.isGroupMode
      ? this.groupApiUrl(query)
      : this.projectApiUrl(query);
  }

  async addComment(comment: NewComment): Promise<Comment> {
    await this.ensureIssueProjectCached(comment.featureId);
    const body = buildCommentBody(comment);
    const gitlabNote = await this.createNote(comment.featureId, body);
    return mapGitLabNoteToComment(gitlabNote, comment.featureId);
  }

  async getCommentsByFeatureId(featureId: string): Promise<Comment[]> {
    await this.ensureFeatureExists(featureId);
    const allNotes = await this.fetchIssueNotes(featureId, 'desc');
    const commentNotes = filterUserComments(allNotes);
    return convertNotesToComments(commentNotes, featureId);
  }

  async addFeature(feature: NewFeature & { author: string }): Promise<Feature> {
    const gitlabIssue = await this.createRoadmapIssue(feature);
    return mapGitLabIssueToFeature(gitlabIssue);
  }

  async getAllFeatures(): Promise<Feature[]> {
    this.logger.info('Fetching all roadmap features from GitLab');
    const gitlabIssues = await this.fetchAllRoadmapIssues();
    const voteCounts = await this.collectAllVoteCounts(gitlabIssues);
    return convertIssuesToFeatures(gitlabIssues, voteCounts);
  }

  async getFeatureById(id: string): Promise<Feature> {
    await this.ensureIssueProjectCached(id);
    const gitlabIssue = await this.fetchIssueById(id);
    const voteCount = await this.getVoteCount(id);
    return mapGitLabIssueToFeature(gitlabIssue, voteCount);
  }

  async updateFeatureStatus(
    id: string,
    status: FeatureStatus,
  ): Promise<Feature> {
    await this.ensureIssueProjectCached(id);
    const existingIssue = await this.fetchIssueById(id);
    const updatedLabels = replaceStatusLabels(
      existingIssue.labels ?? [],
      status,
    );
    const updatedIssue = await this.updateIssueLabels(id, updatedLabels);
    // Label updates don't touch votes, so without this the mapping would
    // fall back to GitLab's native upvotes and misreport the marker count.
    const voteCount = await this.getVoteCount(id);
    return mapGitLabIssueToFeature(updatedIssue, voteCount);
  }

  async toggleVote(
    featureId: string,
    voter: string,
  ): Promise<{ voteAdded: boolean; voteCount: number }> {
    await this.ensureIssueProjectCached(featureId);
    await this.invalidateCachedVotes(featureId);
    const voterKeys = voterMarkerKeys(voter);
    const votesByUser = await this.collectVoteMarkersByUser(featureId);
    const existingNoteIds = voterKeys.flatMap(
      key => votesByUser.get(key) ?? [],
    );

    if (existingNoteIds.length > 0) {
      await this.removeVote(featureId, existingNoteIds, votesByUser, voterKeys);
    } else {
      await this.addVote(featureId, votesByUser, voter);
    }

    // Don't cache the locally modified map because a concurrent toggle may
    // have added notes we never saw, and the snapshot would then serve a
    // wrong count for the cache TTL. Invalidate and let the next read refetch.
    // The returned count is still this request's local view, which is a
    // deliberate trade-off since an exact answer would cost another full
    // notes fetch and the next board load self-corrects anyway.
    await this.invalidateCachedVotes(featureId);
    return {
      voteAdded: existingNoteIds.length === 0,
      voteCount: votesByUser.size,
    };
  }

  async getVoteCount(featureId: string): Promise<number> {
    await this.ensureIssueProjectCached(featureId);
    const votes = await this.getOrFetchVotes(featureId);
    return votes.size;
  }

  async getVoteCounts(featureIds: string[]): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    for (const id of featureIds) {
      counts[id] = await this.getVoteCount(id);
    }
    return counts;
  }

  async hasVoted(featureId: string, voter: string): Promise<boolean> {
    await this.ensureIssueProjectCached(featureId);
    const votes = await this.getOrFetchVotes(featureId);
    return voterMarkerKeys(voter).some(key => votes.has(key));
  }

  async hasVotedBatch(
    featureIds: string[],
    voter: string,
  ): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {};
    for (const id of featureIds) {
      results[id] = await this.hasVoted(id, voter);
    }
    return results;
  }
}
