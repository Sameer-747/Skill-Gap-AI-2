// Real, live, pre-filled search links to actual job portals — no API key,
// no scraping, nothing fabricated. "Apply Now" used to just record a fake
// internal application; this instead sends the student to genuine current
// listings on Naukri / LinkedIn Jobs / Indeed for that exact role + location.

function slugify(text) {
  return (text || '')
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function buildJobSearchLinks(role, location) {
  const isRemote = !location || /remote/i.test(location);
  const roleSlug = slugify(role) || 'jobs';
  const locSlug = slugify(location);

  const naukri = isRemote
    ? `https://www.naukri.com/${roleSlug}-jobs?k=${encodeURIComponent(role)}`
    : `https://www.naukri.com/${roleSlug}-jobs-in-${locSlug}?k=${encodeURIComponent(role)}&l=${encodeURIComponent(location)}`;

  // f_WT=2 is LinkedIn's own "Remote" work-type filter — safe to include
  // alongside a location since it narrows rather than replaces it.
  const linkedin = `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(role)}&location=${encodeURIComponent(isRemote ? 'India' : location)}${isRemote ? '&f_WT=2' : ''}`;

  const indeed = `https://in.indeed.com/jobs?q=${encodeURIComponent(role)}&l=${encodeURIComponent(isRemote ? 'Remote' : location)}`;

  return { naukri, linkedin, indeed };
}

module.exports = { buildJobSearchLinks, slugify };
