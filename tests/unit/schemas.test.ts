import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { projectSchema, resumeSchema, statSchema } from '../../src/lib/schemas';

const load = (name: string) =>
  JSON.parse(readFileSync(new URL(`../../src/data/${name}.json`, import.meta.url), 'utf8')) as Array<
    Record<string, unknown>
  >;

const withoutId = ({ id: _id, ...rest }: Record<string, unknown>) => rest;

describe('project schema', () => {
  const projects = load('projects');

  it('accepts every project in the data file', () => {
    for (const p of projects) expect(projectSchema.safeParse(withoutId(p)).success).toBe(true);
  });

  it('rejects a project with its links removed', () => {
    const stripped = { ...withoutId(projects[0]!), links: {} };
    const result = projectSchema.safeParse(stripped);
    expect(result.success).toBe(false);
  });

  it('rejects a non-https link', () => {
    const p = { ...withoutId(projects[1]!), links: { github: 'http://github.com/x' } };
    expect(projectSchema.safeParse(p).success).toBe(false);
  });
});

describe('stat schema', () => {
  const stats = load('stats');

  it('accepts every stat in the data file', () => {
    for (const s of stats) expect(statSchema.safeParse(withoutId(s)).success).toBe(true);
  });

  it('accepts a same-page anchor and rejects a non-https link or a malformed anchor', () => {
    const base = withoutId(stats[0]!);
    expect(statSchema.safeParse({ ...base, href: '#ai-operations-system' }).success).toBe(true);
    expect(statSchema.safeParse({ ...base, href: 'http://github.com/x' }).success).toBe(false);
    expect(statSchema.safeParse({ ...base, href: '#Not An Id' }).success).toBe(false);
  });

  it('every anchor stat points at a project card that exists', () => {
    const projectIds = new Set(load('projects').map((p) => p.id));
    const anchors = stats.map((s) => s.href).filter((h): h is string => typeof h === 'string' && h.startsWith('#'));
    expect(anchors).toEqual(['#ai-operations-system']);
    for (const a of anchors) expect(projectIds.has(a.slice(1)), `${a} has no matching project`).toBe(true);
  });
});

describe('resume schema', () => {
  const [resume] = load('resume');

  it('accepts the resume data file', () => {
    const result = resumeSchema.safeParse(withoutId(resume!));
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it('has no phone field: adding one is rejected', () => {
    const result = resumeSchema.safeParse({ ...withoutId(resume!), phone: '555 010 0000' });
    expect(result.success).toBe(false);
  });

  it('lists experience newest first by end date', () => {
    type Job = { dates?: string; roles: Array<{ dates: string }> };
    const endYear = (dates: string) =>
      /present/i.test(dates) ? Number.POSITIVE_INFINITY : Math.max(...(dates.match(/\d{4}/g) ?? []).map(Number));
    const ends = (resume!.experience as Job[]).map((job) =>
      Math.max(...[job.dates, ...job.roles.map((r) => r.dates)].filter((d): d is string => Boolean(d)).map(endYear)),
    );
    expect(ends).toEqual([...ends].sort((a, b) => b - a));
  });
});
