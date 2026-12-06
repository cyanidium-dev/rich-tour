// Lets Node import the site's own content modules (src/widgets/*/model/content.ts): an imported
// .webp photo becomes { localFile: <absolute path> } instead of Next's static image data.
// Use: node --import ./scripts/lib/image-loader.mts <script>
import { register } from "node:module";

register("./image-hooks.mts", import.meta.url);
