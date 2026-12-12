/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static HTML export so the site can be hosted free on GitHub Pages.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};
export default nextConfig;
