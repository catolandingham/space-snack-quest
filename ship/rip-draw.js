/* The pieces that fly off in the hold. The game's own jacket, boomerang horns and beard, not new shapes. */
import { drawSquatchJacket } from "../src/modules/squatch-jacket.js";
import { drawBoomerang } from "../src/modules/disguise-art.js";
import { drawMopsBeardShape, WORN_BEARD } from "../src/modules/pickup-people-art.js";

window.SSQShipRip = { drawSquatchJacket, drawBoomerang, drawMopsBeardShape, WORN_BEARD };
