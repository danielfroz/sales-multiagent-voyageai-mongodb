'use client'

import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <main className="flex flex-1 w-full max-w-3xl flex-col items-center justify-center gap-12 py-32 px-16">
        <header className="text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Real State Inc
          </h1>
          <p className="mt-4 text-zinc-600 dark:text-zinc-400">
            Helping you buy or rent your next property.
          </p>
          <p>
            Select your persona.
          </p>
        </header>

        <div className="grid w-full gap-6 sm:grid-cols-2">
          <Link
            href="/chat"
            className="group flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-8 transition hover:border-zinc-900 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-100"
          >
            <h2 className="text-xl font-semibold">Customers</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Find your next home — chat with our assistant.
            </p>
          </Link>

          <Link
            href="/admin"
            className="group flex flex-col gap-2 rounded-lg border border-zinc-200 bg-white p-8 transition hover:border-zinc-900 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-100"
          >
            <h2 className="text-xl font-semibold">Administration</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Manage properties, listings, and operations.
            </p>
          </Link>
        </div>
      </main>
    </div>
  );
}
