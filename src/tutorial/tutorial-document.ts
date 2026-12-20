import type { PmakerDocument } from "../core/model/pmaker-document";
import { TUTORIAL_MANIFEST } from "./tutorial-manifest";
import tutorialStyles from "./tutorial.css?raw";
import pmakerUiStyles from "../styles.css?raw";
import brandMark from "../../public/pm-monogram-soft.svg?raw";
import gameStyles from "./game.css?raw";
import gameScript from "./game.js?raw";
import slide01 from "./slides/01-welcome.html?raw";
import slide02 from "./slides/02-workspace.html?raw";
import slide03 from "./slides/03-html-slides.html?raw";
import slide04 from "./slides/04-interactive-demo.html?raw";
import slide05 from "./slides/05-structure.html?raw";
import slide06 from "./slides/06-edit-preview.html?raw";
import slide07 from "./slides/07-presenters.html?raw";
import slide08 from "./slides/08-counter.html?raw";
import slide09 from "./slides/09-present.html?raw";
import slide10 from "./slides/10-save-export.html?raw";
const tutorialFiles=[
 {path:"tutorial.css",content:tutorialStyles},{path:"pmaker-ui.css",content:pmakerUiStyles},{path:"brand.svg",content:brandMark},{path:"game.css",content:gameStyles},{path:"game.js",content:gameScript},
 {path:"slides/01-welcome.html",content:slide01},{path:"slides/02-workspace.html",content:slide02},{path:"slides/03-html-slides.html",content:slide03},{path:"slides/04-interactive-demo.html",content:slide04},{path:"slides/05-structure.html",content:slide05},{path:"slides/06-edit-preview.html",content:slide06},{path:"slides/07-presenters.html",content:slide07},{path:"slides/08-counter.html",content:slide08},{path:"slides/09-present.html",content:slide09},{path:"slides/10-save-export.html",content:slide10}
] as const;
export function createTutorialDocument():PmakerDocument{return{manifest:structuredClone(TUTORIAL_MANIFEST),files:tutorialFiles.map(({path,content})=>({path,data:new TextEncoder().encode(content)}))};}