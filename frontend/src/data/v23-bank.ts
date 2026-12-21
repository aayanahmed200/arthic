import type { V23Question } from "./v23-bank-helpers.js";
import { V23_LCAT_NET } from "./v23-lcat-net.js";
import { V23_CSS_MDCAT } from "./v23-css-mdcat.js";
import { applyEnglishNotes } from "./v23-english-notes.js";

export const V23_BANK: V23Question[] = applyEnglishNotes([...V23_LCAT_NET, ...V23_CSS_MDCAT]);
