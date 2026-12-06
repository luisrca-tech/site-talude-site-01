import type { MetadataRoute } from 'next'
import { ambiente } from '@/lib/naranja/metadata'
import { sitemapPara } from '@/lib/naranja/seo'
import { site } from '@/lib/site/config'

/** Production only; elsewhere /sitemap.xml is an empty urlset (robots.txt does not point to it). */
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapPara(ambiente, site)
}
