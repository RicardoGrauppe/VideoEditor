import React from "react";
import { Composition } from "remotion";
import { buildDefaultVisualPlan } from "../lib/visual-plan";
import { DEFAULT_EDITOR_OPTIONS } from "../lib/editor-options";
import { VideoEdit, type VideoEditProps } from "./VideoEdit";

export const Root: React.FC = () => (
  <Composition
    id="VideoEdit"
    component={VideoEdit}
    durationInFrames={900}   // overridden at render time via calculateMetadata
    fps={30}
    width={720}
    height={1280}
    defaultProps={{
      videoFile: "sample.mp4",
      words: [],
      keywords: [],
      durationMs: 30000,
      visualPlan: buildDefaultVisualPlan(0),
      editorOptions: DEFAULT_EDITOR_OPTIONS,
    } satisfies VideoEditProps}
    calculateMetadata={({ props }) => ({
      durationInFrames: Math.ceil((props.durationMs / 1000) * 30),
    })}
  />
);
