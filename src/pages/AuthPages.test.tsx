import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LoginPage } from './AuthPages';

afterEach(cleanup);

function renderLogin(next: string) {
  render(
    <MemoryRouter initialEntries={[`/login?next=${encodeURIComponent(next)}`]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
      </Routes>
    </MemoryRouter>,
  );
  return screen.getByRole('link', { name: 'Create an account' });
}

describe('login return destination', () => {
  it('preserves a safe internal editor path, query and hash', () => {
    const signupLink = renderLogin('/resume/123/content?view=compact#summary');

    expect(signupLink).toHaveAttribute(
      'href',
      '/signup?next=%2Fresume%2F123%2Fcontent%3Fview%3Dcompact%23summary',
    );
  });

  it.each([
    ['protocol-relative path', '//evil.example/path'],
    ['slash-backslash authority-like path', '/\\evil.example/path'],
    ['tab control character', '/\tevil.example/path'],
    ['newline control character', '/\nevil.example/path'],
    ['encoded protocol-relative path', '/%2f%2fevil.example/path'],
    ['absolute external URL', 'https://evil.example/path'],
  ])('does not forward a %s as the signup return path', (_label, next) => {
    const signupLink = renderLogin(next);

    expect(signupLink).toHaveAttribute('href', '/signup');
  });
});
