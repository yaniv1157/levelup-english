import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="text-8xl mb-6">404</div>
        <h1 className="text-3xl font-bold text-foreground">Page not found</h1>
        <p className="mt-4 text-lg text-muted">
          Sorry, we couldn&apos;t find the page you&apos;re looking for. It
          might have been moved or no longer exists.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center mt-8 px-8 py-4 bg-primary text-white text-lg font-semibold rounded-xl hover:bg-primary-hover transition-colors"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
