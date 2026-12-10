export const SITE = {
  title: 'Solarium',
  author: 'Don Helios',
  tagline: 'Cloud engineering notes, personal projects & digital garden.',
  description:
    'Solarium — Don Helios’s personal portfolio and tech blog covering cloud architecture, AWS, DevOps, and personal projects.',
  url: 'https://donhelios.com',
  email: 'donhelios@outlook.com',
  github: 'https://github.com/Don-Helios',
  avatar: '/images/Sun-Profile.png',
  logo: '/images/icon.png',
} as const;

export function formatDate(date: Date, lang: 'en' | 'es' = 'en'): string {
  return date.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function getReadingTime(body?: string): number {
  if (!body) return 1;
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
