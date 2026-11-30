import React from "react";
import Head from "next/head";
import Link from "next/link";

export default function Custom404() {
  return (
    <>
      <Head>
        <title>Page Not Found — Update Aggregator Pipeline</title>
      </Head>
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-8 text-center space-y-4">
          <div className="text-3xl font-mono font-bold text-blue-400">404</div>
          <h2 className="text-base font-bold text-white">Route Not Found</h2>
          <p className="text-xs text-slate-400">
            The requested dashboard route does not exist.
          </p>
          <Link
            href="/review"
            className="inline-block px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            Return to Review Queue
          </Link>
        </div>
      </div>
    </>
  );
}
