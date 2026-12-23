import madeInTheShop from "../ads/made-in-the-shop.json";
import weeklySpecials from "../ads/weekly-specials.json";
import thisWeekend from "../ads/this-weekend.json";
import weeknightDinner from "../ads/weeknight-dinner.json";
import holidayPreorder from "../ads/holiday-preorder.json";
import cookout from "../ads/cookout.json";
import newBatch from "../ads/new-batch.json";
import partyTrays from "../ads/party-trays.json";
import type { Ad } from "./types";

/** Add a new ad: copy a file in ads/, change its id, and list it here. */
export const ads = [madeInTheShop, weeklySpecials, thisWeekend, weeknightDinner, holidayPreorder, cookout, newBatch, partyTrays] as unknown as Ad[];
