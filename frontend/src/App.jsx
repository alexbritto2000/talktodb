import React, { useEffect, useRef, useState } from "react";

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [responseData, setResponseData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [connection, setConnection] = useState({
    server: "(localdb)\\MSSQLLocalDB",
    database: "ecommerce",
  });

  const scrollRef = useRef(null);

  const handleSubmit = async () => {
    if (!prompt.trim()) {
      setError("Please enter a question first.");
      return;
    }

    setLoading(true);
    setError("");
    setResponseData(null);

    try {
      const res = await fetch("http://localhost:8000/query", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt,
          connection,
        }),
      });

      const result = await res.json();

      if (result.error) {
        setError(result.error);
      } else {
        setResponseData(result);
      }
    } catch (err) {
      setError(
        "Unable to connect to the backend. Make sure FastAPI is running on port 8000."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (responseData && scrollRef.current) {
      setTimeout(() => {
        scrollRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    }
  }, [responseData]);

  const handleClear = () => {
    setPrompt("");
    setResponseData(null);
    setError("");
  };

  const handleConnectionChange = (e) => {
    setConnection({
      ...connection,
      [e.target.name]: e.target.value,
    });
  };

  const copySQL = async () => {
    if (responseData?.sql) {
      await navigator.clipboard.writeText(responseData.sql);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white">

      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Talk<span className="text-emerald-400">To</span>DB
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Ask questions. Get SQL. See your data.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
            <span className="text-xs font-medium text-emerald-300">
              SQL Server
            </span>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto max-w-7xl px-6 py-8">

        {/* Intro */}
        <div className="mb-8">
          <h2 className="text-3xl font-semibold tracking-tight">
            Talk to your database
          </h2>

          <p className="mt-2 max-w-2xl text-slate-400">
            Describe what you want in plain English and let AI generate the
            SQL query for you.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">

          {/* Database connection */}
          <aside className="h-fit rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl">

            <div className="mb-5">
              <h3 className="font-semibold">Database Connection</h3>
              <p className="mt-1 text-xs text-slate-500">
                SQL Server connection details
              </p>
            </div>

            <div className="space-y-4">

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Server
                </label>

                <input
                  name="server"
                  value={connection.server}
                  onChange={handleConnectionChange}
                  placeholder="(localdb)\\MSSQLLocalDB"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-slate-300">
                  Database
                </label>

                <input
                  name="database"
                  value={connection.database}
                  onChange={handleConnectionChange}
                  placeholder="ecommerce"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/10"
                />
              </div>

              {/* Connection status */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400"></span>

                  <span className="text-xs font-medium text-slate-300">
                    Windows Authentication
                  </span>
                </div>

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Using Trusted Connection to connect to SQL Server.
                </p>
              </div>

            </div>
          </aside>

          {/* Query area */}
          <section>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">

              <div className="mb-5">
                <h3 className="text-lg font-semibold">
                  Ask your database
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Example: Show all users from the users table
                </p>
              </div>

              {/* Prompt */}
              <div className="rounded-2xl border border-slate-700 bg-slate-950 p-4 transition focus-within:border-emerald-400/60">

                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && e.ctrlKey) {
                      handleSubmit();
                    }
                  }}
                  placeholder="Ask something like: Show all users from users table..."
                  className="h-40 w-full resize-none bg-transparent text-base text-white outline-none placeholder:text-slate-600"
                />

                <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3">

                  <span className="text-xs text-slate-600">
                    Press Ctrl + Enter to run
                  </span>

                  <div className="flex gap-3">

                    <button
                      onClick={handleClear}
                      disabled={loading}
                      className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
                    >
                      Clear
                    </button>

                    <button
                      onClick={handleSubmit}
                      disabled={loading}
                      className="rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {loading ? "Generating..." : "Run Query →"}
                    </button>

                  </div>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="mt-5 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                  ❌ {error}
                </div>
              )}

            </div>

            {/* Result */}
            {responseData && (
              <div ref={scrollRef} className="mt-6 space-y-6">

                {/* SQL */}
                <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl">

                  <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
                    <div>
                      <h3 className="font-semibold">
                        Generated SQL
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        SQL generated by AI
                      </p>
                    </div>

                    <button
                      onClick={copySQL}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-300 transition hover:bg-slate-800"
                    >
                      Copy
                    </button>
                  </div>

                  <pre className="overflow-x-auto p-5 text-sm leading-7 text-emerald-300">
                    {responseData.sql}
                  </pre>

                </div>

                {/* Data */}
                <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 shadow-xl">

                  <div className="border-b border-slate-800 px-5 py-4">
                    <h3 className="font-semibold">
                      Query Result
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      Data returned from your database
                    </p>
                  </div>

                  <div className="overflow-x-auto">

                    {responseData.data?.length > 0 ? (
                      <table className="min-w-full text-left text-sm">

                        <thead className="bg-slate-950">
                          <tr>
                            {Object.keys(responseData.data[0]).map((key) => (
                              <th
                                key={key}
                                className="whitespace-nowrap border-b border-slate-800 px-5 py-3 font-medium text-slate-400"
                              >
                                {key}
                              </th>
                            ))}
                          </tr>
                        </thead>

                        <tbody>
                          {responseData.data.map((row, rowIndex) => (
                            <tr
                              key={rowIndex}
                              className="transition hover:bg-slate-800/40"
                            >
                              {Object.values(row).map((value, colIndex) => (
                                <td
                                  key={colIndex}
                                  className="whitespace-nowrap border-b border-slate-800 px-5 py-3 text-slate-300"
                                >
                                  {String(value ?? "")}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>

                      </table>
                    ) : (
                      <div className="p-8 text-center text-sm text-slate-500">
                        Query executed successfully, but no rows were returned.
                      </div>
                    )}

                  </div>

                </div>

              </div>
            )}

          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 text-center text-xs text-slate-600">
        TalkToDB • AI-powered SQL assistant
      </footer>

    </div>
  );
}
