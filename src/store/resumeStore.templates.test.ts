import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import { TEMPLATES } from '../lib/templates';
import type { Resume } from '../types';
import { useResumeStore } from './resumeStore';

vi.mock('../lib/api', () => ({
  createResume: vi.fn(),
  friendlyError: (error: unknown) => String(error),
}));

describe('resume creation content defaults', () => {
  beforeEach(() => {
    localStorage.clear();
    useResumeStore.getState().reset();
    vi.clearAllMocks();
    vi.mocked(api.createResume).mockImplementation(async (resume) => resume as Resume);
  });

  afterEach(() => {
    useResumeStore.getState().reset();
  });

  it('creates a populated sample from a template while blank-start stays empty', async () => {
    const selectedTemplate = TEMPLATES[0];

    const fromTemplate = await useResumeStore.getState().createFromTemplate(selectedTemplate);
    const blank = await useResumeStore.getState().createBlank();

    expect(fromTemplate.content.personal.fullName).not.toBe('');
    expect(fromTemplate.content.sections.length).toBeGreaterThan(0);
    expect(blank.content.personal.fullName).toBe('');
    expect(blank.content.sections).toHaveLength(0);
  });
});
