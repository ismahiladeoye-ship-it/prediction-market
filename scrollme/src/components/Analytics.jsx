import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { loadAnalytics, pauseFor } from '../utils/analytics';

// Starts Google Analytics for visitors who already pressed Accept, and keeps it
// off on shop staff pages. Page changes are counted by Google Analytics itself
// (enhanced measurement, "page changes based on browser history events").
const Analytics = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    loadAnalytics(pathname);
    pauseFor(pathname);
  }, [pathname]);
  return null;
};

export default Analytics;
