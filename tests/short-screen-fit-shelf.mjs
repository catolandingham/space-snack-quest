/**
 * Every control is reachable on a short phone screen: eight of the shelf games (ship/*.html).
 * The checks are in short-screen-fit.mjs (with ship/fit.js), the page lists in short-screen-fit-pages.mjs. Two suites, so each stops under 20 minutes.
 *   node tests/short-screen-fit-shelf.mjs
 */
import { SHELF, runPages } from "./short-screen-fit-pages.mjs";

runPages(SHELF);
