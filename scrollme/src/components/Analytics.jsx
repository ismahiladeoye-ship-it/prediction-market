import { useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import { countVisits, loadAnalytics, pauseFor } from '../utils/analytics';
import { selectIsAdmin } from '../store/slices/userSlice';

// Starts Google Analytics for visitors who already pressed Accept, and
// Cloudflare's cookie-free count for everyone who hasn't pressed Reject. Both stay
// off on shop staff pages, and Cloudflare's leaves out signed-in staff altogether.
// Page changes inside the shop are counted by the two scripts themselves (in Google:
// enhanced measurement, "page changes based on browser history events").
const Analytics = () => {
  const { pathname } = useLocation();
  const isStaff = Boolean(useSelector(selectIsAdmin));
  useEffect(() => {
    loadAnalytics(pathname);
    pauseFor(pathname);
    countVisits(isStaff);
  }, [pathname, isStaff]);
  return null;
};

export default Analytics;
