/** @type {import('next').NextConfig} */
const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
})

const nextConfig = {
  images: {
    domains: ['your-project.supabase.co'], // replace with your Supabase project URL
  },
}

module.exports = withPWA(nextConfig)
