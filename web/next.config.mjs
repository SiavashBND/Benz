const api = process.env.API_URL ?? 'http://localhost:4000';

export default {
  // Product images are served by the API; proxy them so the browser needs one origin.
  async rewrites() {
    return [{ source: '/images/:path*', destination: `${api}/images/:path*` },
      { source: '/api/admin/:path*', destination: `${api}/admin/:path*` },
      { source: '/api/orders/:path*', destination: `${api}/orders/:path*` }];
  },
};
