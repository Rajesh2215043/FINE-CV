import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as api from '../lib/api';
import { makeRecord } from '../lib/templates';
import type { Resume } from '../types';
import { useResumeStore } from './resumeStore';

vi.mock('../lib/api', () => ({
  deleteResume: vi.fn(),
  updateResume: vi.fn(),
  friendlyError: (error: unknown) => String(error),
}));

const draftKey = (id: string) => `flowcv:draft:${id}`;
const makeResume = (title: string) => makeRecord(null, title, { populated: false }) as Resume;

describe('resume autosave when deleting resumes', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    useResumeStore.getState().reset();
    vi.clearAllMocks();
    vi.mocked(api.deleteResume).mockResolvedValue(undefined);
  });

  afterEach(() => {
    useResumeStore.getState().reset();
    vi.useRealTimers();
  });

  it('saves a pending edit when deleting a different resume', async () => {
    const current = makeResume('Current resume');
    const other = makeResume('Other resume');
    vi.mocked(api.updateResume).mockResolvedValue({
      ...current,
      updatedAt: '2026-12-20T12:00:00.000Z',
    });
    useResumeStore.setState({ resumes: [current, other] });

    await useResumeStore.getState().openResume(current.id);
    useResumeStore.getState().updateCurrent((draft) => {
      draft.content.personal.fullName = 'Alex Morgan — updated';
    });
    await useResumeStore.getState().deleteById(other.id);
    await vi.advanceTimersByTimeAsync(900);

    expect(api.updateResume).toHaveBeenCalledWith(
      current.id,
      expect.objectContaining({
        content: expect.objectContaining({
          personal: expect.objectContaining({ fullName: 'Alex Morgan — updated' }),
        }),
      }),
    );
    expect(useResumeStore.getState().current?.content.personal.fullName).toBe('Alex Morgan — updated');
  });

  it('clears the current draft when deleting the current resume', async () => {
    const current = makeResume('Current resume');
    useResumeStore.setState({ resumes: [current] });

    await useResumeStore.getState().openResume(current.id);
    useResumeStore.getState().updateCurrent((draft) => {
      draft.content.personal.fullName = 'Unsaved name';
    });
    expect(localStorage.getItem(draftKey(current.id))).not.toBeNull();

    await useResumeStore.getState().deleteById(current.id);

    expect(useResumeStore.getState().current).toBeNull();
    expect(localStorage.getItem(draftKey(current.id))).toBeNull();
  });
});
