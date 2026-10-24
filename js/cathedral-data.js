// Shared content for the Cathedral page. Sources: davidmadethis.com, TechCabal (May 2026), Speaker Deck, CrispNG (Oct 2026).
// The static markup in index.html mirrors this file; JS only uses it for live GitHub numbers.
export const PROJECTS = [
  { t: 'MY-RIDE', group: 'oss', lang: 'Django and JS', d: 'Carpooling and ride-sharing app built with Django and Bootstrap.', stars: 68, forks: 34, repo: 'MY-RIDE', link: 'https://github.com/othreecodes/MY-RIDE' },
  { t: 'APX', group: 'oss', lang: 'Java', d: 'A JavaFX library for building MVC desktop applications.', stars: 46, forks: 7, repo: 'APX', link: 'https://github.com/othreecodes/APX' },
  { t: 'QuickSend', group: 'oss', lang: 'Java', d: 'Mails templated applications with your CV to many companies at once.', stars: 27, forks: 7, repo: 'Quicksend', link: 'https://github.com/othreecodes/Quicksend' },
  { t: 'PyCon NG Avatars', group: 'oss', lang: 'Python', d: 'Branded avatar generator for PyCon Nigeria 2017, used by hundreds of attendees.', stars: 12, forks: 3, repo: 'pyconngavi', link: 'https://github.com/othreecodes/pyconngavi' },
  { t: 'CURRICULA', group: 'oss', lang: 'TypeScript', d: 'Tracks course outlines and collects after-class feedback to improve class interaction.', stars: 6, forks: 1, repo: 'CURRICULA', link: 'https://github.com/othreecodes/CURRICULA' },
  { t: 'Interswitch Python SDK', group: 'oss', lang: 'Python', d: 'Unofficial Python client for Nigeria’s biggest payment processor.', stars: 0, forks: 0, repo: 'interswitch-python-sdk', link: 'https://github.com/othreecodes/interswitch-python-sdk' },
];

export async function fetchRepoStats() {
  const out = {};
  await Promise.all(PROJECTS.filter(p => p.repo).map(async p => {
    try {
      const r = await fetch('https://api.github.com/repos/othreecodes/' + p.repo);
      if (r.ok) { const j = await r.json(); out[p.repo] = { stars: j.stargazers_count, forks: j.forks_count }; }
    } catch (e) {}
  }));
  return out;
}

export async function fetchGitHub() {
  try {
    const r = await fetch('https://api.github.com/users/othreecodes');
    if (!r.ok) throw 0;
    const j = await r.json();
    return { repos: j.public_repos, followers: j.followers, since: new Date(j.created_at).getFullYear() };
  } catch (e) { return null; }
}
