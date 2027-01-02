import { act, screen } from '@testing-library/react';
import { Link } from 'react-router-dom';
import Analytics from './Analytics';
import * as analytics from '../utils/analytics';
import { logOut, setUser } from '../store/slices/userSlice';
import { renderWithProviders } from '../test/renderWithProviders';

const user = { id: 'u1', firstName: 'Sam', lastName: 'Taylor', email: 'sam@example.com', username: 'sam' };

describe('Analytics', () => {
  const OLD = process.env.REACT_APP_VERCEL_ANALYTICS;
  const scripts = () => document.head.querySelectorAll('script[src="/_vercel/insights/script.js"]');
  const counts = () => {
    const [, ask] = window.vaq.find(([command]) => command === 'beforeSend');
    return Boolean(ask({ type: 'pageview', url: window.location.href }));
  };
  const clean = () => {
    scripts().forEach((s) => s.remove());
    delete window.va;
    delete window.vaq;
  };

  beforeEach(() => {
    localStorage.clear();
    clean();
    process.env.REACT_APP_VERCEL_ANALYTICS = 'on';
    analytics._resetForTests();
  });

  afterAll(() => {
    clean();
    if (OLD === undefined) delete process.env.REACT_APP_VERCEL_ANALYTICS;
    else process.env.REACT_APP_VERCEL_ANALYTICS = OLD;
  });

  it('counts guests and customers, and adds the script once however many pages they open', () => {
    const { store } = renderWithProviders(
      <>
        <Analytics />
        <Link to='/men'>Men</Link>
      </>
    );
    expect(scripts()).toHaveLength(1);
    act(() => screen.getByRole('link', { name: 'Men' }).click());
    act(() => {
      store.dispatch(setUser({ ...user, roles: ['user'] }));
    });
    expect(counts()).toBe(true);
    expect(scripts()).toHaveLength(1);
  });

  it.each(['admin', 'super_admin'])('leaves out a signed-in %s until they sign out', (role) => {
    const { store } = renderWithProviders(<Analytics />, { preloadedState: { user: { ...user, roles: [role], isAuthenticated: true } } });
    expect(scripts()).toHaveLength(0);
    act(() => {
      store.dispatch(logOut());
    });
    expect(scripts()).toHaveLength(1);
  });

  it('stops counting when a member of staff signs in part way through', () => {
    const { store } = renderWithProviders(<Analytics />);
    expect(counts()).toBe(true);
    act(() => {
      store.dispatch(setUser({ ...user, roles: ['admin'] }));
    });
    expect(counts()).toBe(false);
  });
});
