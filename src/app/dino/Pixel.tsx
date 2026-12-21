"use client";
import { memo, useLayoutEffect, useRef, type ReactNode } from "react";

// Render artwork once per changed layer. The canvas keeps its native pixel grid
// as the room resizes. Only CSS transforms run during a gesture.
export const Pixel = memo(function Pixel({
  width,
  height,
  viewBox,
  children,
  ink,
  className = "",
  stretch = false,
  scenery = false,
  cover = false,
}: {
  width: number;
  height: number;
  viewBox?: string;
  children?: ReactNode;
  ink?: string;
  className?: string;
  stretch?: boolean;
  scenery?: boolean;
  cover?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const node = ref.current,
      source = node?.firstElementChild;
    const ctx = node?.getContext("2d");
    if (!node || !ctx || !source) return;
    const image = new Image();
    let observer: ResizeObserver | undefined;
    image.onload = () => {
      // Rasterise SVG separately. Drawing a vector straight to the small
      // canvas still enables edge smoothing in Blink and WebKit.
      const raster = document.createElement("canvas");
      raster.width = width * 3;
      raster.height = height * 3;
      const sourceContext = raster.getContext("2d");
      if (!sourceContext) return;
      sourceContext.drawImage(image, 0, 0);
      const pet = scenery
        ? node
            .closest(".app-shell")
            ?.querySelector<HTMLElement>(
              ".dn-pet,.da-carrier>.dn-art,.da-bather>.dn-art",
            )
        : null;
      const paint = () => {
        // Sample all scenery at the pixel pitch of the 80 × 96 character.
        const unit = Math.max(1, (pet?.offsetHeight || 288) / 96);
        const cols = scenery
          ? Math.max(1, Math.round(node.clientWidth / unit))
          : width;
        const rows = scenery
          ? Math.max(1, Math.round(node.clientHeight / unit))
          : height;
        if (node.width !== cols) node.width = cols;
        if (node.height !== rows) node.height = rows;
        ctx.clearRect(0, 0, cols, rows);
        ctx.imageSmoothingEnabled = false;
        if (cover) {
          const ratio = Math.max(cols / raster.width, rows / raster.height);
          const w = Math.round(raster.width * ratio),
            h = Math.round(raster.height * ratio);
          ctx.drawImage(
            raster,
            Math.round((cols - w) / 2),
            Math.round((rows - h) / 2),
            w,
            h,
          );
        } else ctx.drawImage(raster, 0, 0, cols, rows);
      };
      paint();
      if (scenery) {
        observer = new ResizeObserver(paint);
        observer.observe(node);
        if (pet) observer.observe(pet);
      }
    };
    image.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(new XMLSerializer().serializeToString(source));
    return () => {
      image.onload = null;
      observer?.disconnect();
    };
  }, [ink, width, height, viewBox, children, stretch, scenery, cover]);
  return (
    <canvas
      aria-hidden="true"
      className={"dn-px " + className}
      ref={ref}
      style={scenery ? { aspectRatio: width + "/" + height } : undefined}
      width={width}
      height={height}
    >
      <svg
        shapeRendering="crispEdges"
        width={width * 3}
        height={height * 3}
        viewBox={viewBox ?? "0 0 " + width + " " + height}
        preserveAspectRatio={stretch ? "none" : "xMidYMid meet"}
      >
        {ink ? <g dangerouslySetInnerHTML={{ __html: ink }} /> : children}
      </svg>
    </canvas>
  );
});
