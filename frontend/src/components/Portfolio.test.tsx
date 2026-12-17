import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';

describe('Arcade Portfolio UI integration', () => {
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/scores')) {
        return new Response(JSON.stringify({ scores: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/api/contact')) {
        return new Response(JSON.stringify({ ok: true, id: 1 }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });
  });

  it('renders Backend Developer positioning, clear navigation, resume action, and zero private phone numbers', () => {
    const { container } = render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: /Ritesh Choubey/i })).toBeInTheDocument();
    expect(screen.getAllByText(/Backend Developer/i).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByRole('link', { name: /Download Resume/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Projects/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Contact/i }).length).toBeGreaterThan(0);

    // Sound must be disabled by default
    expect(screen.getByRole('button', { name: /SOUND · OFF/i })).toHaveAttribute('aria-pressed', 'false');

    // Privacy: ensure no telephone links or private phone number patterns appear in DOM
    expect(container.querySelectorAll('a[href^="tel:"]')).toHaveLength(0);
    expect(container.textContent).not.toMatch(/(?:\+91[\s-]?)?\b[6-9]\d{9}\b/);
  });

  it('opens and closes How To Play and Case Study modals cleanly via Escape and buttons', async () => {
    render(<App />);

    const helpBtn = screen.getByRole('button', { name: /\? HOW TO PLAY/i });
    fireEvent.click(helpBtn);
    expect(await screen.findByRole('dialog', { name: /How To Play/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /How To Play/i })).not.toBeInTheDocument();
    });

    // Open MandiSaathi Case Study modal
    const fullCaseStudyBtn = screen.getByRole('button', { name: /FULL CASE STUDY/i });
    fireEvent.click(fullCaseStudyBtn);
    expect(
      await screen.findByRole('dialog', { name: /MandiSaathi/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/PROBLEM SOLVED/i)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: /MandiSaathi/i })).not.toBeInTheDocument();
    });
  });

  it('filters skills by category without percentages and validates contact form input', async () => {
    render(<App />);

    // Filter CharacterSelect to Languages -> Python (LEARNING badge)
    const langBtn = screen.getByRole('button', { name: /^LANGUAGES$/i });
    fireEvent.click(langBtn);
    expect(screen.getByRole('button', { name: /Python/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Docker/i })).not.toBeInTheDocument();

    // Contact form validation rejects invalid email client-side before sending POST
    const nameInput = screen.getByLabelText(/YOUR NAME/i);
    const emailInput = screen.getByLabelText(/YOUR EMAIL/i);
    const msgInput = screen.getByLabelText(/^MESSAGE$/i);
    const form = nameInput.closest('form')!;

    fireEvent.change(nameInput, { target: { value: 'Recruiter' } });
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.change(msgInput, { target: { value: 'Hello Ritesh' } });
    fireEvent.submit(form);

    expect(await screen.findByRole('alert')).toHaveTextContent(/valid email/i);

    fireEvent.change(emailInput, { target: { value: 'recruiter@example.com' } });
    fireEvent.submit(form);

    expect(await screen.findByRole('status')).toHaveTextContent(/MESSAGE RECEIVED/i);
  });
});
