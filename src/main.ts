import "./page";
import { find } from "./dom";
import { startDrawings } from "./drawings";
import { startLessons } from "./lessons";

startDrawings();
startLessons();

// The page works without 3D, so a browser without WebGL only shows a picture of the desk
import("./scenes")
  .then(({ startDesk }) => startDesk(find<HTMLCanvasElement>("#desk"), find("#desk-spot")))
  .catch(() => document.documentElement.classList.add("no-3d"));
