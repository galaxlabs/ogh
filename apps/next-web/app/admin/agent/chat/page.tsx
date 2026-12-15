import type { Metadata } from "next";
import Link from "next/link";
import { AgentChat } from "@/components/cms/agent-chat";

export const metadata: Metadata = {
  title: "Agent Chat",
  robots: { index: false, follow: false },
};

export default function AgentChatPage() {
  return (
    <div className="dark min-h-screen bg-[#070b14] text-slate-100">
      <header className="border-b border-white/10 bg-[#0d1424]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin" className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-medium text-slate-200 hover:bg-white/10">
              ← Content Studio
            </Link>
            <Link href="/admin/agent" className="rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white">
              Content Agent
            </Link>
            <Link href="/admin/agent/chat" className="rounded-lg bg-amber-500/20 px-3 py-1.5 font-semibold text-amber-200">
              Agent Chat
            </Link>
            <Link href="/admin/agent/demand" className="rounded-lg px-3 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white">
              Demand Miner
            </Link>
          </div>
          <a href="https://hub.openguidehub.org/" target="_blank" rel="noopener noreferrer" className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-emerald-300 hover:bg-emerald-500/20">
            Agent Hub ↗
          </a>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-semibold text-white">Agent chat</h1>
          <p className="mt-1 text-sm text-slate-300">
            Give the agent a piece of content. It plans the articles that come next, files them under
            the right category and publishes them on a schedule.
          </p>
        </header>
        <AgentChat />
      </main>
    </div>
  );
}
