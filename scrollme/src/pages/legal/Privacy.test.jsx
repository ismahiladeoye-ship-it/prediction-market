import { act, fireEvent, screen } from '@testing-library/react';
import Privacy from './Privacy';
import { OPEN_COOKIE_SETTINGS } from '../../utils/analytics';
import { renderWithProviders } from '../../test/renderWithProviders';

// The policy must describe the visitor counting that is really switched on.
describe('Privacy policy', () => {
  const OLD = { ga: process.env.REACT_APP_GA_ID, vercel: process.env.REACT_APP_VERCEL_ANALYTICS };
  const set = (ga, vercel) =>
    Object.entries({ REACT_APP_GA_ID: ga, REACT_APP_VERCEL_ANALYTICS: vercel }).forEach(([name, value]) => {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    });

  afterEach(() => set(OLD.ga, OLD.vercel));

  it('mentions neither counter when both are off', () => {
    set();
    renderWithProviders(<Privacy />);
    expect(screen.getByText(/We don't use advertising or analytics cookies/)).toBeInTheDocument();
    expect(screen.queryByText(/count visits/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Google Analytics/)).not.toBeInTheDocument();
  });

  it('says we count visits, who counts, why we may, and how to say no', () => {
    set('G-TEST1234', 'on');
    renderWithProviders(<Privacy />);
    expect(screen.getByText('We count visits to our site')).toBeInTheDocument();
    expect(screen.getByText(/shows us which pages people open, which website they came from/)).toBeInTheDocument();
    expect(screen.getByText(/To count visits: our legitimate interest in improving our site/)).toBeInTheDocument();
    expect(screen.getByText(/Vercel, which counts visits for us, unless you press Reject/)).toBeInTheDocument();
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
