"use client";

import { Component, type ReactNode } from "react";
import { AlertTriangle, Box, RefreshCw } from "lucide-react";

interface AnatomyErrorBoundaryProps {
  topicTitle: string;
  /** Only provided when this topic actually has a 3D schematic to open. */
  onOpenSchematic?: () => void;
  /** Called before re-rendering children: clear the cached failed request. */
  onRetry: () => void;
  children: ReactNode;
}

interface AnatomyErrorBoundaryState {
  failed: boolean;
}

/**
 * The real anatomy model is a ~7.6 MB glTF fetch plus meshopt decoding.
 * If it fails (offline, blocked request, decode error) the 3D viewport must
 * not collapse into an empty dark box — show the reason and a usable way out.
 */
export default class AnatomyErrorBoundary extends Component<
  AnatomyErrorBoundaryProps,
  AnatomyErrorBoundaryState
> {
  state: AnatomyErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): AnatomyErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[3D anatomy] model failed to load", error);
  }

  private retry = () => {
    this.props.onRetry();
    this.setState({ failed: false });
  };

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-950 p-6">
        <div className="max-w-sm text-center space-y-3">
          <div className="mx-auto w-11 h-11 rounded-full bg-amber-500/15 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
          </div>
          <p className="text-sm font-semibold text-slate-100">
            Real anatomy model could not be loaded
          </p>
          <p className="text-xs leading-relaxed text-slate-400">
            The anatomical model for “{this.props.topicTitle}” did not download or
            could not be decoded. Check your connection and try again
            {this.props.onOpenSchematic
              ? ", or continue with the labelled 3D schematic for this topic."
              : "."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={this.retry}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Try again
            </button>
            {this.props.onOpenSchematic && (
              <button
                type="button"
                onClick={this.props.onOpenSchematic}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
              >
                <Box className="w-3.5 h-3.5" />
                Open 3D Schematic
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
