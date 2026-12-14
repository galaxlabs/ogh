const PUBLICATIONS = {
  main: {
    key: 'main',
    code: '',
    brandName: 'OpenGuideHub',
    badge: 'Your Knowledge Hub',
    heroTitle: 'Explore clear guides across technology, science, and open learning',
    heroSubtitle: 'A multilingual library of practical articles, tools, tutorials, and explainers.',
    heroImage: 'https://images.unsplash.com/photo-1699100329878-7f28bb780787',
    heroOverlay: 'from-black/70 via-black/50 to-black/70',
    nav: [
      { label: 'Home', path: '/' },
      { label: 'Articles', path: '/articles' },
      { label: 'Categories', path: '/categories' },
      { label: 'Downloads', path: '/downloads' },
      { label: 'About', path: '/about' },
    ],
    categories: [],
    lanes: ['AI', 'AI Tools', 'FOSS', 'Tutorials', 'Security'],
  },
  tech: {
    key: 'tech',
    code: 'TECH',
    brandName: 'OpenGuideHub Tech',
    badge: 'Developer and Cloud Desk',
    heroTitle: 'Programming, cloud, DevOps, and practical developer guides',
    heroSubtitle: 'A focused technology publication with tutorials, tooling notes, and beginner-friendly explainers.',
    heroImage: 'https://images.unsplash.com/photo-1518770660439-4636190af475',
    heroOverlay: 'from-slate-950/90 via-blue-950/70 to-cyan-950/80',
    nav: [
      { label: 'Tech Home', path: '/' },
      { label: 'Tutorials', path: '/articles?category=tutorial' },
      { label: 'Cloud', path: '/articles?q=cloud' },
      { label: 'Programming', path: '/articles?q=programming' },
      { label: 'Tools', path: '/downloads' },
    ],
    categories: ['Technology', 'Programming', 'Tutorial', 'Tutorials', 'Cloud', 'DevOps', 'Article'],
    lanes: ['Programming', 'Cloud', 'DevOps', 'Tools', 'Tutorials'],
  },
  ai: {
    key: 'ai',
    code: 'AI_TOOLS',
    brandName: 'OpenGuideHub AI',
    badge: 'AI Tools and Agent Lab',
    heroTitle: 'AI tools, agents, automation, and simple artificial intelligence guides',
    heroSubtitle: 'A separate AI publication for tools, workflows, agents, prompts, and beginner AI explainers.',
    heroImage: 'https://images.unsplash.com/photo-1677442136019-21780ecad995',
    heroOverlay: 'from-violet-950/90 via-fuchsia-950/70 to-slate-950/80',
    nav: [
      { label: 'AI Home', path: '/' },
      { label: 'AI Tools', path: '/articles?q=tools' },
      { label: 'Agents', path: '/articles?q=agent' },
      { label: 'Beginner AI', path: '/articles?q=artificial intelligence' },
      { label: 'Reviews', path: '/reviews' },
    ],
    categories: ['Artificial Intelligence', 'AI Tools', 'AI Agents', 'Automation', 'Review', 'Guide', 'Explainer'],
    lanes: ['AI Tools', 'Agents', 'Automation', 'Beginner AI', 'Reviews'],
  },
  science: {
    key: 'science',
    code: 'SCIENCE',
    brandName: 'OpenGuideHub Science',
    badge: 'Science Learning Journal',
    heroTitle: 'Physics, chemistry, biology, and science learning made simple',
    heroSubtitle: 'A quieter science-first publication for students, explainers, and research simplification.',
    heroImage: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d',
    heroOverlay: 'from-emerald-950/90 via-teal-950/70 to-slate-950/80',
    nav: [
      { label: 'Science Home', path: '/' },
      { label: 'Physics', path: '/articles?q=physics' },
      { label: 'Chemistry', path: '/articles?q=chemistry' },
      { label: 'Biology', path: '/articles?q=biology' },
      { label: 'Research', path: '/articles?category=research' },
    ],
    categories: ['Science', 'Physics', 'Chemistry', 'Biology', 'Research', 'Explainer'],
    lanes: ['Physics', 'Chemistry', 'Biology', 'Research', 'Students'],
  },
};

export function getCurrentPublicationConfig() {
  if (typeof window === 'undefined') return PUBLICATIONS.main;

  const params = new URLSearchParams(window.location.search);
  const forced = params.get('site');
  if (forced && PUBLICATIONS[forced]) return PUBLICATIONS[forced];

  const hostname = window.location.hostname.toLowerCase();
  const subdomain = hostname.split('.')[0];
  return PUBLICATIONS[subdomain] || PUBLICATIONS.main;
}

export function filterArticlesForPublication(articleList, publication) {
  if (!publication?.code) return articleList;
  const categories = new Set((publication.categories || []).map((item) => item.toLowerCase()));
  return articleList.filter((article) => {
    if (article.publication === publication.code) return true;
    return categories.has(String(article.category || '').toLowerCase());
  });
}

export function mergePublicationArticles(staticArticles, remoteArticles, publication) {
  if (!publication?.code) return remoteArticles.length ? remoteArticles : staticArticles;
  if (remoteArticles.length) return remoteArticles;
  return filterArticlesForPublication(staticArticles, publication);
}

export function getPublicationSiteUrl(publication) {
  if (typeof window !== 'undefined') return window.location.origin;
  return publication?.key && publication.key !== 'main'
    ? `https://${publication.key}.openguidehub.org`
    : 'https://openguidehub.org';
}
