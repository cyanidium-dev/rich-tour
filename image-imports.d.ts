// Next types `*.svg` imports as `any` for svgr compatibility. This site imports SVG files as
// static images for next/image; these longer prefixes take precedence over Next's `*.svg`.
declare module "./assets/*.svg" {
  import type { StaticImageData } from "next/image";
  const content: StaticImageData;
  export default content;
}
declare module "../assets/*.svg" {
  import type { StaticImageData } from "next/image";
  const content: StaticImageData;
  export default content;
}
declare module "../../assets/*.svg" {
  import type { StaticImageData } from "next/image";
  const content: StaticImageData;
  export default content;
}
