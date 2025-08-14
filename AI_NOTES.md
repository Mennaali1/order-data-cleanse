# AI_NOTES.md

## Prompts I Used with GPT

1. **City Normalization**  
   _"Write a function to normalize city names using a CSV lookup table."_  
   → Helped generate a reusable function that maps city names like "6 Oct", "6th of October", and "6 October" to a single canonical form.

2. **Organizing code and Warning Handling**  
   _"Suggest ways for more Organized code and Write a warning handling function to handle warnings of orders given."_  
   → Produced a helper to collect and store warnings for issues like duplicates, late deliveries, and address mismatches.

3. **Test Code Creation**  
   _"Create test code similar to the one I've written adapted to run the test cases given."_  
   → Generated matching test code so I could validate normalization, deduplication, and reconciliation.

4. **Adding threshold:**
   _" suggest function to address similarity. "_.  
   → GPT suggested using Deduplication heuristics with 70% similarity threshold.

---

## What I Changed and Why

**Change:** Replaced `fs.readFileSync` with `fs.promises.readFile`.  
**Reason:** Async handling prevents blocking the event loop when processing large files.

**Change:** Created a new `testPaths/` folder just for the updated test file paths.  
**Reason:** GPT mixed new test cases with old ones, making results unreliable.

**Change:** Allowed orders like `ORD-999` to be included in reconciliation.  
**Reason:** GPT skipped them because they weren’t in `orders.json`; I modified the code to add them to the `unexpected` array.

---

## One Thing GPT Got Wrong (and I Fixed)

**Path Handling**
GPT hardcoded forward slashes in file paths, causing the script to fail on Windows.
Fix: I replaced hardcoded paths with path.join() so the code works on all operating systems.
