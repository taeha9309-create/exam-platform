// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs';


afterEach(cleanup);

describe('Tabs', () => {
  it('탭 역할·선택 상태를 노출하고 키보드(화살표)로 이동한다', async () => {
    render(
      <Tabs defaultValue="a">
        <TabsList className="extra" aria-label="구분">
          <TabsTrigger value="a">가</TabsTrigger>
          <TabsTrigger value="b">나</TabsTrigger>
        </TabsList>
        <TabsContent value="a">가 내용</TabsContent>
        <TabsContent value="b">나 내용</TabsContent>
      </Tabs>,
    );
    expect(screen.getByRole('tablist').className).toContain('extra');
    const a = screen.getByRole('tab', { name: '가' });
    expect(a.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').textContent).toBe('가 내용');
    a.focus();
    fireEvent.keyDown(a, { key: 'ArrowRight' });
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('tab', { name: '나' })));
  });
});
