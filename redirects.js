const redirects = async () => {
  const internetExplorerRedirect = {
    destination: '/ie-incompatible.html',
    has: [
      {
        type: 'header',
        key: 'user-agent',
        value: '(.*Trident.*)', // all ie browsers
      },
    ],
    permanent: false,
    source: '/:path((?!ie-incompatible.html$).*)', // all pages except the incompatibility page
  }

  // Images renamed for search (20/11/2026): old addresses keep working for anything that linked them
  const renamedImages = [
    { source: '/car_2.jpg', destination: '/prestige-performance-car-nissan-gtr.jpg', permanent: true },
    { source: '/car.png', destination: '/prestige-car-finance-ferrari.png', permanent: true },
  ]

  // Website spec pages (04/12/2026): /valuation split into /part-exchange and /sell-your-car, the profile
  // page is now /about, and template pages that weren't Autoprestige's are gone. Old addresses keep working.
  const pageMoves = [
    { source: '/valuation', destination: '/sell-your-car', permanent: true },
    { source: '/contents/profile', destination: '/about', permanent: true },
    { source: '/accessories', destination: '/usedcars', permanent: true },
    { source: '/promotions', destination: '/usedcars', permanent: true },
    { source: '/vacancies', destination: '/contact', permanent: true },
  ]

  const redirects = [internetExplorerRedirect, ...renamedImages, ...pageMoves]

  return redirects
}

export default redirects
