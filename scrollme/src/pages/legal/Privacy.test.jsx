import { act, fireEvent, screen } from '@testing-library/react';
import Privacy from './Privacy';
import { OPEN_COOKIE_SETTINGS } from '../../utils/analytics';
import { renderWithProviders } from '../../test/renderWithProviders';

// The policy must describe the visitor counting that is really switched on.
describe('Privacy policy', () => {
  const OLD = { ga: process.env.REACT_APP_GA_ID, cf: process.env.REACT_APP_CF_ANALYTICS_TOKEN };
  const set = (ga, cf) =>
    Object.entries({ REACT_APP_GA_ID: ga, REACT_APP_CF_ANALYTICS_TOKEN: cf }).forEach(([name, value]) => {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    });

  afterEach(() => set(OLD.ga, OLD.cf));

  it('mentions neither counter when both are off', () => {
    set();
    renderWithProviders(<Privacy />);
    expect(screen.getByText(/We don't use advertising or analytics cookies/)).toBeInTheDocument();
    expect(screen.queryByText(/Cloudflare/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Google Analytics/)).not.toBeInTheDocument();
  });

  it("explains Cloudflare's count, who gets it, why we may, and how to say no", () => {
    set('G-TEST1234', '0123456789abcdef0123456789abcdef');
    renderWithProviders(<Privacy />);
    expect(screen.getByText('Cloudflare Web Analytics')).toBeInTheDocument();
    expect(screen.getByText(/counts visits for us without cookies\. It shows us which pages people open/)).toBeInTheDocument();
    expect(screen.getByText(/To count visits without cookies: our legitimate interest/)).toBeInTheDocument();
    expect(screen.getByText(/Cloudflare, which counts visits for us without cookies, unless you press Reject/)).toBeInTheDocument();
    expect(screen.getByText('Google Analytics')).toBeInTheDocument();
    const opened = jest.fn();
    window.addEventListener(OPEN_COOKIE_SETTINGS, opened);
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'open the cookie notice' }));
    });
    window.removeEventListener(OPEN_COOKIE_SETTINGS, opened);
    expect(opened).toHaveBeenCalledTimes(1);
  });
});
