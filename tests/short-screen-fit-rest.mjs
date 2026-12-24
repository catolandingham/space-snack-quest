/**
 * Every control is reachable on a short phone screen: every page the shelf suite does not take: the game itself, five shelf games, the handshake, the three rides (ship/leg*.html) and the pieces (pieces/*.html).
 * The checks are in short-screen-fit.mjs (with ship/fit.js), the page lists in short-screen-fit-pages.mjs. Two suites, so each stops under 20 minutes.
 *   node tests/short-screen-fit-rest.mjs
 */
import { REST, runPages } from "./short-screen-fit-pages.mjs";

runPages(REST);
