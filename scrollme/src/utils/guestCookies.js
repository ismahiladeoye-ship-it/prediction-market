// What the shop's server leaves in this browser for someone without an account, for 30
// days (backend/api/services/guests.js). Safari clears a page's own storage after a week
// without a visit, so these bring back what was in it.
const read = (name) =>
  document.cookie
    .split('; ')
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1) || '';

export const hasBagCookie = () => read('hasBag') === 'yes';
export const savedItemIds = () =>
  read('savedItems')
    .split('.')
    .filter((id) => /^[a-f\d]{24}$/i.test(id));
