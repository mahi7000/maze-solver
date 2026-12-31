import {
  ArrowRight,
  BarChart3,
  GraduationCap,
  Play,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';

import { ALGORITHM_OPTIONS } from '../utils/algorithms';

const TEAM = [
  {
    name: 'Mahi',
    role: 'Backend & Algorithms',
    detail: 'FastAPI, maze generation and validation, BFS, DFS, Dijkstra, A*, performance measurement.',
  },
  {
    name: 'Meaza',
    role: 'Frontend & Visualization',
    detail: 'React, Vite, Tailwind CSS, maze grid visualization, solver and comparison experiences.',
  },
];

/** Landing page: project overview, algorithm cards and entry points. */
export function HomePage() {
  return (
    <div className="space-y-14">
      <section className="pt-4 sm:pt-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
          <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
          AASTU · SWENG5012 · Advanced Algorithms and Problem Solving
        </span>

        <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
          Maze <span className="text-blue-600">Solver</span>
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
          Explore how four classic pathfinding algorithms find their way through
          a maze. Generate a grid, pick an algorithm, and watch the search
          unfold — then compare how BFS, DFS, Dijkstra, and A* behave on the
          same maze.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            to="/solver"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Start solving
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/comparison"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <BarChart3 className="h-4 w-4" aria-hidden="true" />
            Compare algorithms
          </Link>
        </div>
      </section>

      <section aria-labelledby="algorithms-heading">
        <div className="max-w-2xl">
          <h2
            id="algorithms-heading"
            className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl"
          >
            Four algorithms, one shared contract
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
            Every algorithm runs on the backend from scratch and returns the
            same result shape: path, visited cells, explored nodes, path length,
            and execution time.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {ALGORITHM_OPTIONS.map((option) => (
            <article
              key={option.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${option.barClass}`}
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {option.label}
                </span>
              </div>
              <h3 className="mt-2 text-base font-semibold text-slate-900">
                {option.name}
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">
                {option.description}
              </p>
              <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-500">
                <div className="flex gap-1">
                  <dt className="font-medium text-slate-600">Time:</dt>
                  <dd>{option.timeComplexity}</dd>
                </div>
                <div className="flex gap-1">
                  <dt className="font-medium text-slate-600">Space:</dt>
                  <dd>{option.spaceComplexity}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="team-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-blue-600" aria-hidden="true" />
          <h2
            id="team-heading"
            className="text-lg font-semibold tracking-tight text-slate-900"
          >
            Built by
          </h2>
        </div>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          {TEAM.map((member) => (
            <div key={member.name}>
              <p className="text-sm font-semibold text-slate-900">
                {member.name}{' '}
                <span className="font-normal text-slate-500">
                  · {member.role}
                </span>
              </p>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                {member.detail}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
