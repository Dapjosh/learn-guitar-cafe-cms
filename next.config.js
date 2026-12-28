/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    qualities: [25, 50, 75, 90, 100],
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'kids-guitar-dojo.b-cdn.net',
        port: '',
      },
      {
        protocol: 'https',
        hostname: 'images.prismic.io',
        port: '',
      }
    ],
  },
};

// The video review page stays out of search engines and AI tools (also set in its page metadata)
const NO_INDEX = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai' }];
nextConfig.headers = async () => [
  { source: '/share-your-story', headers: NO_INDEX },
  // The thank-you page after sending a review
  { source: '/share-your-story/:path*', headers: NO_INDEX },
  // Guitar Vision private check-in uploads
  { source: '/guitar-vision/upload', headers: NO_INDEX },
];

module.exports = nextConfig;
