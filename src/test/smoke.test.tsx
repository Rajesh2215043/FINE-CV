import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('test environment', () => {
  it('renders a DOM element and exposes accessible queries', () => {
    render(<button type="button">Ready to test</button>);

    expect(screen.getByRole('button', { name: 'Ready to test' })).toBeInTheDocument();
  });
});
