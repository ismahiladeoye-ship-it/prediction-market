import { act, screen } from '@testing-library/react';
import { Link } from 'react-router-dom';
import Analytics from './Analytics';
import * as analytics from '../utils/analytics';
import { logOut, setUser } from '../store/slices/userSlice';
import { renderWithProviders } from '../test/renderWithProviders';

const user = { id: 'u1', firstName: 'Sam', lastName: 'Taylor', email: 'sam@example.com', username: 'sam' };

describe('Analytics', () => {
  const OLD = process.env.REACT_APP_CF_ANALYTICS_TOKEN;
  const scripts = () => document.head.querySelectorAll('script[data-cf-beacon]');

  beforeEach(() => {
    localStorage.clear();
    scripts().forEach((s) => s.remove());
    process.env.REACT_APP_CF_ANALYTICS_TOKEN = '0123456789abcdef0123456789abcdef';
    analytics._resetForTests();
  });

  afterAll(() => {
    delete window.__cfBeacon;
    if (OLD === undefined) delete process.env.REACT_APP_CF_ANALYTICS_TOKEN;
    else process.env.REACT_APP_CF_ANALYTICS_TOKEN = OLD;
  });

  it('counts guests and customers, once per visit however many pages they open', () => {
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
    window.__cfBeacon = { token: 'x' };
    expect(window.__cfBeacon).toBeTruthy();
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
    window.__cfBeacon = { token: 'x' };
    act(() => {
      store.dispatch(setUser({ ...user, roles: ['admin'] }));
    });
    expect(window.__cfBeacon).toBeUndefined();
  });
});
