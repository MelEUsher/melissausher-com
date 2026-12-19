import { z } from 'astro/zod';

const url = z.url({ protocol: /^https$/ });

/** A same-page anchor, such as #ai-operations-system. It scrolls; it never opens a tab. */
const anchor = z.string().regex(/^#[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** Every project card must end in something to click: a live link, a repo, or the diagram. */
/** The file() loader passes each entry's id through to the schema. */
const entryId = z.string().min(1).optional();

export const projectSchema = z
  .object({
    id: entryId,
    order: z.number().int().positive(),
    title: z.string().min(1),
    context: z.string().min(1).optional(),
    bullets: z.array(z.string().min(1)).min(1),
    builtWith: z.array(z.string().min(1)).optional(),
    links: z
      .object({
        live: z
          .object({ label: z.enum(['Live site', 'Live product']), url })
          .strict()
          .optional(),
        github: url.optional(),
        diagram: z.literal(true).optional(),
      })
      .strict(),
  })
  .strict()
  .refine((p) => Boolean(p.links.live || p.links.github || p.links.diagram), {
    message: 'Every project needs at least one link: live, GitHub, or the diagram.',
    path: ['links'],
  });

export const statSchema = z
  .object({
    id: entryId,
    order: z.number().int().positive(),
    numeral: z.string().min(1),
    caption: z.string().min(1),
    /** The caption continues the numeral with no space (the "17-agent" stat). */
    joinCaption: z.boolean().optional(),
    /** An https link opens in a new tab; an anchor scrolls to a card on this page. */
    href: z.union([url, anchor]).optional(),
  })
  .strict();

const role = z
  .object({
    title: z.string().min(1),
    dates: z.string().min(1),
    bullets: z.array(z.string().min(1)).min(1),
  })
  .strict();

/**
 * The resume has no phone field, and every object is strict, so a phone number
 * cannot be added through the data. The build-time check also scans the output.
 */
export const resumeSchema = z
  .object({
    id: entryId,
    name: z.string().min(1),
    headline: z.string().min(1),
    location: z.string().min(1),
    email: z.email(),
    profiles: z.array(z.object({ label: z.string().min(1), url }).strict()).min(1),
    skills: z.array(z.object({ label: z.string().min(1), items: z.string().min(1) }).strict()).min(1),
    experience: z
      .array(
        z
          .object({
            org: z.string().min(1),
            orgNote: z.string().min(1).optional(),
            dates: z.string().min(1).optional(),
            roles: z.array(role).min(1),
          })
          .strict(),
      )
      .min(1),
    projects: z.array(
      z
        .object({
          name: z.string().min(1),
          stack: z.array(z.string().min(1)).min(1),
          links: z.array(z.object({ label: z.string().min(1), url }).strict()).min(1),
          bullets: z.array(z.string().min(1)).min(1),
        })
        .strict(),
    ),
    education: z.array(z.string().min(1)).min(1),
  })
  .strict();

export type Resume = z.infer<typeof resumeSchema>;
