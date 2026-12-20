import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { createBlankContent, createSampleContent } from '../lib/defaults';
import type { ParsedResult } from '../lib/importResume';
import { makeRecord } from '../lib/templates';
import type { Resume } from '../types';
import { useResumeStore } from '../store/resumeStore';
import { ImportResumeModal } from './ImportResumeModal';
import { parseResumeText } from '../lib/importResume';

vi.mock('../lib/importResume', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/importResume')>();
  return {
    ...actual,
    extractTextFromFile: vi.fn(),
    parseResumeText: vi.fn(),
  };
});

const PASTE_TEXT = 'Alex Morgan\nalex.morgan@example.com\nProduct Designer';

function renderImportModal(onClose = vi.fn()) {
  render(
    <MemoryRouter>
      <ImportResumeModal open onClose={onClose} />
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByRole('tab', { name: 'Paste text' }));
  fireEvent.change(screen.getByLabelText('Paste your resume text'), {
    target: { value: PASTE_TEXT },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Sort my text into sections' }));
}

async function finishPasteParsing() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(380);
  });
}

describe('ImportResumeModal personal-only imports', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useResumeStore.getState().reset();
    vi.clearAllMocks();
  });

  afterEach(() => {
    useResumeStore.getState().reset();
    vi.useRealTimers();
  });

  it('imports confirmed personal details and links when no sections are selected', async () => {
    const sample = createSampleContent();
    const parsed: ParsedResult = {
      personal: {
        ...createBlankContent().personal,
        fullName: 'Alex Morgan',
        jobTitle: 'Product Designer',
        email: 'alex.morgan@example.com',
      },
      links: [sample.links[0]],
      sections: [],
    };
    vi.mocked(parseResumeText).mockReturnValue(parsed);
    const created = makeRecord(null, 'Imported resume', { populated: false }) as Resume;
    const createFromImport = vi
      .spyOn(useResumeStore.getState(), 'createFromImport')
      .mockResolvedValue(created);

    renderImportModal();
    await finishPasteParsing();

    expect(screen.getByLabelText('Full name')).toHaveValue('Alex Morgan');
    expect(screen.getByText(/No labelled sections were recognised/)).toBeInTheDocument();
    const importButton = screen.getByRole('button', { name: /Import resume/ });
    expect(importButton).toBeEnabled();

    await act(async () => {
      fireEvent.click(importButton);
      await Promise.resolve();
    });

    expect(createFromImport).toHaveBeenCalledWith(
      expect.objectContaining({
        personal: expect.objectContaining({
          fullName: 'Alex Morgan',
          jobTitle: 'Product Designer',
          email: 'alex.morgan@example.com',
        }),
        links: [sample.links[0]],
        sections: [],
      }),
      null,
    );
  });

  it('does not offer import when parsing yields no personal details, links, or sections', async () => {
    vi.mocked(parseResumeText).mockReturnValue({
      personal: createBlankContent().personal,
      links: [],
      sections: [],
    });
    const createFromImport = vi.spyOn(useResumeStore.getState(), 'createFromImport');

    renderImportModal();
    await finishPasteParsing();

    expect(screen.queryByRole('button', { name: /Import resume/ })).not.toBeInTheDocument();
    expect(createFromImport).not.toHaveBeenCalled();
  });
});
