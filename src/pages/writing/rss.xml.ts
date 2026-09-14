import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { site } from '../../data/site';
import type { APIContext } from 'astro';

export async function GET(context: APIContext) {
  const entries = (await getCollection('writing', ({ data }) => !data.draft))
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());

  return rss({
    title: `${site.name} — writing`,
    description: site.positioning,
    site: context.site ?? site.url,
    items: entries.map((entry) => ({
      title: entry.data.title,
      pubDate: entry.data.date,
      description: entry.data.description,
      link: `/writing/${entry.id}`,
    })),
    customData: '<language>en-gb</language>',
  });
}
