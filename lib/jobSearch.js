// Optional real live job listings via Adzuna's free public API
// (https://developer.adzuna.com) — free tier, no credit card, ~1000
// calls/month. Every result is a genuine current listing with a real
// redirect_url straight to the posting; nothing here is fabricated.
// If no key is configured, callers should treat this as simply "off" (not
// an error) — the app still works fully via the real search-link buttons.

const ADZUNA_COUNTRY = 'in';

function isJobSearchEnabled() {
  return !!(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY);
}

async function searchLiveJobs({ what, where, page = 1 }) {
  if (!isJobSearchEnabled()) throw new Error('Live job search is not configured (missing ADZUNA_APP_ID/ADZUNA_APP_KEY)');

  const params = new URLSearchParams({
    app_id: process.env.ADZUNA_APP_ID,
    app_key: process.env.ADZUNA_APP_KEY,
    results_per_page: '15',
    'content-type': 'application/json',
  });
  if (what) params.set('what', what);
  if (where) params.set('where', where);

  const url = `https://api.adzuna.com/v1/api/jobs/${ADZUNA_COUNTRY}/search/${page}?${params.toString()}`;
  const res = await fetch(url);

  if (res.status === 401 || res.status === 403) throw new Error('Adzuna rejected the API credentials — check ADZUNA_APP_ID/ADZUNA_APP_KEY');
  if (!res.ok) throw new Error(`Adzuna API error: ${res.status}`);

  const data = await res.json();
  const results = Array.isArray(data.results) ? data.results : [];

  return results.map((r) => ({
    id: r.id,
    title: r.title,
    company: r.company && r.company.display_name,
    location: r.location && r.location.display_name,
    salaryMin: r.salary_min || null,
    salaryMax: r.salary_max || null,
    salaryIsPredicted: r.salary_is_predicted === '1' || r.salary_is_predicted === 1,
    created: r.created,
    description: r.description,
    redirectUrl: r.redirect_url,
    category: r.category && r.category.label,
  }));
}

module.exports = { isJobSearchEnabled, searchLiveJobs };
