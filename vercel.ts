const apiOrigin = process.env.API_ORIGIN?.trim().replace(/\/+$/, '');

export const config = {
  framework: 'vite',
  buildCommand: 'npm run build',
  outputDirectory: 'dist',
  rewrites: [
    ...(apiOrigin ? [{ source: '/api/:path*', destination: apiOrigin + '/api/:path*' }] : []),
    { source: '/about', destination: '/index.html' },
    { source: '/rooms', destination: '/index.html' },
    { source: '/rooms/:slug', destination: '/index.html' },
    { source: '/track-booking', destination: '/index.html' },
  ],
};
