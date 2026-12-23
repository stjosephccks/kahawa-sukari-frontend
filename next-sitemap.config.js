/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: 'https://stjosephchurchkahawasukari.org',
  generateRobotsTxt: true,
  generateIndexSitemap: true,
  exclude: ['/admin*', '/zaka-login', '/zaka-dashboard', '/pay'],
  robotsTxtOptions: {
    policies: [
      {
        userAgent: '*',
        allow: '/',
      },
    ],
  },
};
