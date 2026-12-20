import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeRecord } from '../../lib/templates';
import type { Resume } from '../../types';
import { useResumeStore } from '../../store/resumeStore';
import { AiToolsTab } from './AiToolsTab';

const { downloadBlobMock } = vi.hoisted(() => ({ downloadBlobMock: vi.fn() }));

vi.mock('../../lib/utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../lib/utils')>();
  return { ...actual, downloadBlob: downloadBlobMock };
});

const makeResume = () => makeRecord(null, 'Alex Morgan', { populated: true }) as Resume;

async function openGeneratedCoverLetter() {
  render(
    <MemoryRouter>
      <AiToolsTab resume={makeResume()} onFeedback={vi.fn()} />
    </MemoryRouter>,
  );

  fireEvent.click(screen.getByRole('button', { name: /Draft Cover Letter/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Open tool' }));
  fireEvent.change(screen.getByLabelText('Company name'), {
    target: { value: 'Northstar Design' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Generate cover letter' }));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(350);
  });

  return screen.getByRole('textbox', { name: 'Generated cover letter' }) as HTMLTextAreaElement;
}

describe('generated cover letter editing', () => {
  let writeText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    useResumeStore.getState().reset();
    vi.clearAllMocks();
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  });

  afterEach(() => {
    useResumeStore.getState().reset();
    vi.useRealTimers();
  });

  it('lets the user edit the generated letter', async () => {
    const textarea = await openGeneratedCoverLetter();

    expect(textarea).not.toHaveProperty('readOnly', true);
    fireEvent.change(textarea, { target: { value: 'My edited cover letter.' } });
    expect(textarea).toHaveValue('My edited cover letter.');
  });

  it('copies and downloads the edited letter', async () => {
    const textarea = await openGeneratedCoverLetter();
    const editedLetter = 'My final edited letter for Northstar Design.';
    fireEvent.change(textarea, { target: { value: editedLetter } });

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith(editedLetter);

    fireEvent.click(screen.getByRole('button', { name: 'Download .txt' }));
    expect(downloadBlobMock).toHaveBeenCalledOnce();
    const [blob] = downloadBlobMock.mock.calls[0] as [Blob, string];
    vi.useRealTimers();
    const downloadedText = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsText(blob);
    });
    expect(downloadedText).toContain(editedLetter);
  });
});
