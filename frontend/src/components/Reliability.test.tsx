import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import FinalBoss from './FinalBoss';
import HighScores from './HighScores';
import { submitScore } from '../api/client';

afterEach(() => vi.restoreAllMocks());

it('prevents double submits, retains paragraphs on failure and clears only after storage', async () => {
  const send = vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({ error: 'Storage unavailable' }, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ ok: true, id: 9 }, { status: 201 }));
  render(<FinalBoss />);
  const message = 'Good morning!\n\nनमस्ते 🌍';
  const field = screen.getByLabelText('MESSAGE');
  const form = field.closest('form')!;
  for (const [label, value] of [['YOUR NAME', 'रीना'], ['YOUR EMAIL', 'reena+dev@example.org'], ['MESSAGE', message]]) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  fireEvent.submit(form);
  fireEvent.submit(form);
  expect(await screen.findByRole('alert')).toHaveTextContent('Storage unavailable');
  expect(send).toHaveBeenCalledTimes(1);
  expect(field).toHaveValue(message);
  fireEvent.submit(form);
  expect(await screen.findByRole('status')).toHaveTextContent('saved');
  expect(JSON.parse(String(send.mock.calls[1][1]?.body)).message).toBe(message);
  expect(field).toHaveValue('');
});

it('ignores late filters and preserves the last good board on a temporary refresh failure', async () => {
  const row = { id: 1, game: 'snake', score: 30, name: 'FAST' };
  let resolve!: (response: Response) => void;
  const mock = vi.spyOn(globalThis, 'fetch')
    .mockImplementationOnce(() => new Promise<Response>(r => { resolve = r; }))
    .mockResolvedValueOnce(Response.json({ scores: [row] }))
    .mockResolvedValueOnce(Response.json({ score: row }, { status: 201 }))
    .mockResolvedValueOnce(Response.json({}, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ scores: [] }));
  render(<HighScores />);
  expect(mock.mock.calls[0][0]).toBe('/api/scores?game=pong');
  expect(screen.getByText(/LOADING LEADERBOARD/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'SNAKE' }));
  expect(await screen.findByText('FAST')).toBeVisible();
  await act(async () => resolve(Response.json({ scores: [] })));
  expect(screen.getByText('FAST')).toBeVisible();
  await act(async () => { await submitScore('FAST', 30, 'snake'); });
  expect(await screen.findByText(/temporarily unavailable/)).toBeVisible();
  expect(screen.getByText('FAST')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText(/NO SCORES YET/)).toBeVisible();
});
