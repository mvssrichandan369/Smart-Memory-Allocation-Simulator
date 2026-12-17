/**
 * Educational content for the four placement algorithms (Project #27 core).
 * Text only — every number shown next to it comes from the engine.
 */
import type { AlgorithmType } from "@/types/memory";

export interface AlgorithmLesson {
  definition: string;
  howItWorks: string[];
  advantages: string[];
  disadvantages: string[];
  example: string;
}

export const ALGORITHM_LESSONS: Record<AlgorithmType, AlgorithmLesson> = {
  "first-fit": {
    definition: "First Fit scans memory from the lowest address upward and places the process in the first free block that is large enough.",
    howItWorks: [
      "Start at the lowest memory address.",
      "Examine each block in order, skipping allocated ones.",
      "Stop at the first free block whose size ≥ the request.",
      "If the block is larger, split it: the process takes the front part, the rest stays free.",
      "If no block fits after scanning everything, the allocation fails.",
    ],
    advantages: [
      "Simple and fast — usually few blocks are examined.",
      "Good average performance on mixed workloads.",
    ],
    disadvantages: [
      "Leaves many small holes at the start of memory over time.",
      "Later scans slow down because the beginning fills with small blocks.",
    ],
    example: "Free blocks of 100, 300, 200 and 400 KB, request 180 KB → First Fit takes the 300 KB block (the first one that fits) and splits it into 180 + 120 KB.",
  },
  "best-fit": {
    definition: "Best Fit scans all of memory and places the process in the smallest free block that is large enough, leaving the smallest possible leftover.",
    howItWorks: [
      "Examine every free block in memory.",
      "Among all blocks that fit, choose the smallest one.",
      "Split it: the process takes the front part, the small rest stays free.",
      "If no block fits, the allocation fails.",
    ],
    advantages: [
      "Wastes the least memory per allocation (smallest leftover).",
      "Keeps large free blocks available for large processes.",
    ],
    disadvantages: [
      "Must scan the whole list every time — slower.",
      "Creates many tiny, almost unusable free blocks (worst external fragmentation in practice).",
    ],
    example: "Free blocks of 100, 300, 200 and 400 KB, request 180 KB → Best Fit takes the 200 KB block (smallest that fits) and splits it into 180 + 20 KB.",
  },
  "next-fit": {
    definition: "Next Fit works like First Fit, but instead of restarting at the beginning it resumes the scan from where the last allocation finished, wrapping around to the start when it reaches the end.",
    howItWorks: [
      "Keep a pointer at the position where the last search stopped.",
      "Scan forward from the pointer, skipping allocated blocks.",
      "Stop at the first free block that fits; move the pointer past it.",
      "At the end of memory, wrap around and continue from address 0.",
      "Fail only after a full round trip with no fitting block.",
    ],
    advantages: [
      "Faster than First Fit — no rescanning the busy start of memory.",
      "Spreads allocations evenly across the whole address space.",
    ],
    disadvantages: [
      "Breaks up the large free block at the end of memory quickly.",
      "Can fail slightly more often than First Fit on some workloads.",
    ],
    example: "After allocating near the end of memory, a new request skips the free hole at address 0 and takes the next fitting block after the pointer.",
  },
  "worst-fit": {
    definition: "Worst Fit scans all of memory and places the process in the largest free block, leaving the largest possible leftover.",
    howItWorks: [
      "Examine every free block in memory.",
      "Choose the largest one (it must still fit the request).",
      "Split it: the process takes the front part, the large rest stays free.",
      "If even the largest block is too small, the allocation fails.",
    ],
    advantages: [
      "Leftovers stay large enough to be useful for later requests.",
      "Reduces the number of tiny unusable holes compared to Best Fit.",
    ],
    disadvantages: [
      "Must scan the whole list every time.",
      "Destroys the biggest blocks first, so large processes fail sooner.",
    ],
    example: "Free blocks of 100, 300, 200 and 400 KB, request 180 KB → Worst Fit takes the 400 KB block (the largest) and splits it into 180 + 220 KB.",
  },
};

/**
 * Worked example used on the Algorithms and Learn pages.
 * Layout after setup: [free 100][S1 50][free 300][S2 50][free 200][S3 50][free 400] on 1150 KB,
 * then one 180 KB request — the four algorithms pick four different blocks.
 */
export const EXAMPLE_TOTAL = 1150;
export const EXAMPLE_REQUEST = { processId: "P", size: 180 };
export const EXAMPLE_SETUP = [
  { type: "alloc", processId: "F1", size: 100 },
  { type: "alloc", processId: "S1", size: 50 },
  { type: "alloc", processId: "F2", size: 300 },
  { type: "alloc", processId: "S2", size: 50 },
  { type: "alloc", processId: "F3", size: 200 },
  { type: "alloc", processId: "S3", size: 50 },
  { type: "alloc", processId: "F4", size: 400 },
  { type: "free", processId: "F1" },
  { type: "free", processId: "F2" },
  { type: "free", processId: "F3" },
  { type: "free", processId: "F4" },
] as const;
/** Where each algorithm places the 180 KB request (verified by engine tests). */
export const EXAMPLE_EXPECTED_START: Record<AlgorithmType, number> = {
  "first-fit": 150,
  "best-fit": 500,
  "next-fit": 150,
  "worst-fit": 750,
};
