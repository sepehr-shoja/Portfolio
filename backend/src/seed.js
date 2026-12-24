// Default content used the first time the backend starts (data/db.json does not exist yet).
const ph = (n, label = 'Image') => Array.from({ length: n }, (_, i) => ({ src: '', alt: `${label} ${i + 1}` }))

export const defaultTheme = {
  dark: '#1C1D20',
  darkDark: '#141517',
  blue: '#455CE9',
  blueDark: '#334BD3',
  gray: '#999D9E',
  lightgray: '#E9EAEB',
  white: '#FFFFFF',
  text: '#1C1D20',
}

export const defaultTexts = () => ({
  greetings: ['Hello', 'Bonjour', 'स्वागत हे', 'Ciao', 'Olá', 'おい', 'Hallå', 'Guten tag', 'Hallo'],
  home: {
    roleLead: 'Freelance',
    roleRest: 'Designer & Developer',
    intro: 'Helping brands to stand out in the digital era. Together we will set the new status quo. No nonsense, always on the cutting edge.',
    introSmall: 'The combination of my passion for design, code & interaction positions me in a unique place in the web design world.',
    recentWork: 'Recent work',
    aboutBtn: 'About me',
    moreWork: 'More work',
  },
  work: { h1a: 'Creating next level ', h1b: 'digital products', allLabel: 'All' },
  about: {
    h1a: 'Helping brands thrive ',
    h1b: 'in the digital world',
    text: 'I help companies from all over the world with tailor-made solutions. With each project, I push my work to new horizons, always putting quality first.',
    explore: 'Always exploring',
    servicesTitle: 'I can help you with ',
    services: [
      { title: 'Design', text: 'With a solid track record in designing websites, I deliver strong and user-friendly digital designs.' },
      { title: 'Development', text: 'I build scalable websites from scratch that fit seamlessly with design. My focus is on micro animations, transitions and interaction.' },
      { title: 'The full package', text: 'A complete website from concept to implementation, that is what makes me stand out. Great sense for design and development skills combined.' },
    ],
    badgeA: 'Awwwards',
    badgeB: "judge '19-26",
    badgeText: 'A proud member of an international jury, judging the best websites in the world using expertise as a designer and developer. Micro animations and transitions have my full attention.',
  },
  contact: { h1a: 'Let’s start a ', h1b: 'project together', sendLabel: 'Send it!' },
  footer: { ctaA: 'Let’s work ', ctaB: 'together', button: 'Get in touch' },
  notFound: { h1a: 'Oops, this page', h1b: 'got lost', text: 'The page you are looking for does not exist or has been moved.', button: 'Back home' },
})

export function seed() {
  const cats = [
    { id: 'cat-design', name: 'Design', slug: 'design' },
    { id: 'cat-development', name: 'Development', slug: 'development' },
    { id: 'cat-interaction', name: 'Interaction', slug: 'interaction' },
  ]
  const P = (n, title, location, services, categoryIds, year, color, type, extra = {}) => ({
    id: `p-${String(n).padStart(2, '0')}`,
    slug: `project-${String(n).padStart(2, '0')}`,
    title,
    location,
    services,
    year,
    color,
    categoryIds,
    type,
    thumb: '',
    images: type === 'group' ? ph(extra.count || 4) : type === 'single' ? ph(1) : [],
    before: { src: '', alt: 'Before' },
    after: { src: '', alt: 'After' },
    published: true,
  })
  const dev = ['cat-development', 'cat-interaction']
  const all = ['cat-design', 'cat-development', 'cat-interaction']
  return {
    version: 1,
    settings: {
      siteTitle: 'Your Name • Freelance Designer & Developer',
      description: 'Helping brands thrive in the digital world. Tailor-made digital designs and interactive websites built from scratch.',
      heroName: 'Your Name',
      location: 'The Netherlands',
      timezone: 'Europe/Amsterdam',
      email: 'hello@example.com',
      phone: '+00 0 00 00 00 00',
      showEmail: true,
      showPhone: true,
      version: '2026 © Edition',
      showLocated: true,
      defaultView: 'grid',
      workGridShowText: false,
      workAutoAdvance: false,
      socials: [
        { label: 'Awwwards', url: '#' },
        { label: 'Instagram', url: '#' },
        { label: 'Twitter', url: '#' },
        { label: 'LinkedIn', url: '#' },
      ],
    },
    theme: { ...defaultTheme },
    texts: defaultTexts(),
    images: { 'home.portrait': '', 'footer.avatar': '', 'about.main': '', 'about.secondary': '', 'contact.avatar': '' },
    categories: cats,
    projects: [
      P(1, 'Project 01', 'Spain', 'Interaction & Development', dev, 2024, '#C0CAC9', 'single'),
      P(2, 'Project 02', 'Bali, Indonesia', 'Design & Development', all, 2024, '#E0D9D1', 'group', { count: 4 }),
      P(3, 'Project 03', 'United Kingdom', 'Design & Development', all, 2023, '#48494A', 'compare'),
      P(4, 'Project 04', 'The Netherlands', 'Design & Development', all, 2023, '#101010', 'group', { count: 3 }),
      P(5, 'Project 05', 'Hong Kong', 'Design & Development', all, 2023, '#D6D0C4', 'single'),
      P(6, 'Project 06', 'The Netherlands', 'Design & Development', all, 2023, '#B9C2D6', 'compare'),
      P(7, 'Project 07', 'The Netherlands', 'Design & Development', ['cat-design', 'cat-development'], 2022, '#D8C9C0', 'group', { count: 5 }),
      P(8, 'Project 08', 'Curaçao', 'Interaction & Development', dev, 2022, '#2B3A55', 'single'),
      P(9, 'Project 09', 'United States', 'Interaction & Development', dev, 2022, '#C9D6C3', 'group', { count: 3 }),
      P(10, 'Project 10', 'The Netherlands', 'Design', ['cat-design'], 2021, '#E6D5B8', 'compare'),
      P(11, 'Project 11', 'Germany', 'Design', ['cat-design'], 2021, '#BFBFBF', 'single'),
    ],
    messages: [],
  }
}
