import type { V23Question } from "./v23-bank-helpers.js";
import { V23_LCAT_NET } from "./v23-lcat-net.js";
import { V23_CSS_MDCAT } from "./v23-css-mdcat.js";

export const V23_BANK: V23Question[] = [...V23_LCAT_NET, ...V23_CSS_MDCAT];
