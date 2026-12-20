import React, { isValidElement, type ReactNode } from 'react';
import { Route } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from './App';

function routePaths(node: ReactNode): string[] {
  return React.Children.toArray(node).flatMap((child) => {
    if (!isValidElement(child)) return [];
    const props = child.props as { path?: string; children?: ReactNode };
    const nested = routePaths(props.children);
    return child.type === Route ? [...(props.path ? [props.path] : []), ...nested] : nested;
  });
}

describe('application route contract', () => {
  it('keeps public sharing separate from protected editor routes', () => {
    const paths = routePaths(App());

    expect(paths.filter((path) => path === '/resume/:shareId')).toHaveLength(1);
    expect(paths).toContain('/resume/:resumeId/content');
    expect(paths).toContain('/resume/:resumeId/customization');
    expect(paths).toContain('/resume/:resumeId/ai-tools');
    expect(paths).not.toContain('/resume/:resumeId');
  });
});
