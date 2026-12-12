import Link from "next/link";

export default function NotFound() {
  return (
    <div className="px-4 py-24 md:px-8">
      <p className="meta text-accent">Error 404</p>
      <h1 className="mt-4 text-[44px] font-medium md:text-[64px]">Nothing at this address.</h1>
      <Link href="/" className="meta mt-8 inline-block text-muted underline underline-offset-4 hover:text-fg">
        Back to index
      </Link>
    </div>
  );
}
