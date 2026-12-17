# Flowcharts

## Allocation
```text
        ┌───────────────────────┐
        │ Request (PID, size)   │
        └──────────┬────────────┘
                   ▼
        ┌───────────────────────┐   invalid    ┌──────────────┐
        │ Validate ID & size    ├─────────────►│ Error (400)  │
        └──────────┬────────────┘              └──────────────┘
                   ▼
        ┌───────────────────────┐
        │ MEMCHK: algorithm     │
        │ picks a free block    │
        └──────────┬────────────┘
           found?  │
        ┌── no ────┴──── yes ──┐
        ▼                      ▼
┌──────────────────┐  ┌────────────────────────┐
│ free ≥ size ?    │  │ block.size > size ?    │
│ yes: "external   │  └──────┬──────────┬──────┘
│ fragmentation"   │      yes│          │no (exact fit)
│ no: "insufficient│         ▼          │
│ memory"          │  ┌─────────────┐   │
│ status = failed  │  │ MEMSPLIT    │   │
└──────────────────┘  └──────┬──────┘   │
                             ▼          ▼
                      ┌───────────────────────┐
                      │ MEMALLOC; update      │
                      │ Next Fit pointer,     │
                      │ history, statistics   │
                      └───────────────────────┘
```

## Deallocation
```text
 Request (PID) → is PID allocated? ── no ──► Error (400)
                        │ yes
                        ▼
                 MEMFREE (mark block free)
                        ▼
                 MEMMERGE (join neighbouring free blocks)
                        ▼
                 status = released; record history & statistics
```

## Next Fit search
```text
 start = first block whose end > pointer (or 0 if none)
 for k = 0 .. n-1:
     i = (start + k) mod n
     if block[i] is free and block[i].size ≥ request → return i
 return -1
```
