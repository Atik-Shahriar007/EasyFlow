import { z } from 'zod'
import { isValidISODate } from './date'

const optionalDateSchema = z
  .string()
  .nullable()
  .refine((value) => value === null || isValidISODate(value), 'Enter a valid date')

export const taskDraftSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Add a short title')
    .max(120, 'Keep the title under 120 characters'),
  details: z.string().max(2000, 'Keep details under 2000 characters'),
  dueDate: optionalDateSchema,
  plannedFor: optionalDateSchema,
  isImportant: z.boolean(),
  urgencyOverride: z.boolean().nullable(),
  estimateMinutes: z
    .number()
    .int('Use whole minutes')
    .min(1, 'At least 1 minute')
    .max(1440, 'At most 1440 minutes')
    .nullable(),
  repeatRule: z.enum(['none', 'weekly', 'monthly']),
  projectId: z.string().min(1).nullable(),
})

export type TaskDraft = z.infer<typeof taskDraftSchema>

export const noteDraftSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Add a title')
    .max(90, 'Keep the title under 90 characters'),
  body: z.string().max(10000, 'Keep notes under 10000 characters'),
  tag: z.enum(['Quick note', 'Project idea', 'Personal', 'Study note']),
})

export type NoteDraft = z.infer<typeof noteDraftSchema>

export const projectDraftSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Add a project name')
    .max(45, 'Keep the name under 45 characters'),
  description: z.string().trim().max(240, 'Keep the description under 240 characters'),
  color: z.enum(['violet', 'green', 'orange', 'blue']),
})

export type ProjectDraft = z.infer<typeof projectDraftSchema>

export type FieldErrors = Record<string, string>

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form')
    if (!errors[key]) errors[key] = issue.message
  }
  return errors
}
