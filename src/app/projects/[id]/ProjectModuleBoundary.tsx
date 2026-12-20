"use client";

import React from "react";

import { EstimateSkeleton, ListSkeleton } from "@/app/_ui/Skeleton";

export function ProjectModuleContentSkeleton({rows=3}:{rows?:number}) {
  return <ListSkeleton className="sk-module" rows={rows}/>;
}

export function ProjectModuleSkeleton({title}:{title?:string}) {
  if (title?.startsWith("Смет")) return <EstimateSkeleton/>;
  return <ProjectModuleContentSkeleton/>;
}

type BoundaryProps = {
  title: string;
  resetKey: string;
  children: React.ReactNode;
};

type BoundaryState = { failed: boolean };

export class ProjectModuleBoundary extends React.Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { failed: false };

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true };
  }

  componentDidUpdate(previous: BoundaryProps) {
    if (previous.resetKey !== this.props.resetKey && this.state.failed) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-zinc-900" role="alert">
        <div className="text-sm font-black">{this.props.title} временно не загрузился</div>
        <p className="mt-1 text-sm text-zinc-600">
          Остальная карточка проекта продолжает работать. Можно повторить загрузку только этого блока.
        </p>
        <button
          type="button"
          className="mt-4 inline-flex min-h-10 items-center justify-center rounded-md bg-zinc-950 px-4 text-sm font-bold text-white transition-colors hover:bg-violet-700"
          onClick={() => this.setState({ failed: false })}
        >
          Повторить
        </button>
      </div>
    );
  }
}
