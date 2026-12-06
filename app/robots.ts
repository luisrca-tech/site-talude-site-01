import type { MetadataRoute } from 'next'
import { ambiente } from '@/lib/naranja/metadata'
import { robotsPara } from '@/lib/naranja/seo'

export default function robots(): MetadataRoute.Robots {
  return robotsPara(ambiente)
}
