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
  it('accepts every stat in the data file', () => {
    for (const s of load('stats')) expect(statSchema.safeParse(withoutId(s)).success).toBe(true);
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
});
