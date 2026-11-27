import type { RouteLandingSpec } from './landingData';

const BASE_URL = 'https://mdtodocs.com';

export function structuredData(
  spec: Pick<RouteLandingSpec, 'h1' | 'canonical' | 'description'> & {
    path: string;
    featureBullets?: string[];
  },
) {
  const isHome = spec.path === '/';
  const appNode: Record<string, unknown> = {
    '@type': 'WebApplication',
    '@id': `${spec.canonical}#app`,
    name: isHome ? 'MDToDocs — Markdown to Documents' : `MDToDocs — ${spec.h1}`,
    url: spec.canonical,
    description: spec.description,
    applicationCategory: 'ProductivityApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript for client-side conversion',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    publisher: { '@id': `${BASE_URL}/#org` },
    ...(spec.featureBullets?.length ? { featureList: spec.featureBullets } : {}),
  };

  const graph: Record<string, unknown>[] = [appNode];

  if (isHome) {
    graph.push(
      {
        '@type': 'Organization',
        '@id': `${BASE_URL}/#org`,
        name: 'MDToDocs',
        url: `${BASE_URL}/`,
        logo: `${BASE_URL}/mark.png`,
      },
      {
        '@type': 'WebSite',
        '@id': `${BASE_URL}/#website`,
        name: 'MDToDocs',
        url: `${BASE_URL}/`,
        publisher: { '@id': `${BASE_URL}/#org` },
      },
    );
  } else {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'MDToDocs',
          item: `${BASE_URL}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: spec.h1,
          item: spec.canonical,
        },
      ],
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
