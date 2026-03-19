

# Fix: Add retry logic to the edge function

## Problem
The `review-request` edge function makes a single `fetch` call to OpenAI. Transient TLS errors (`peer closed connection without sending TLS close_notify`) cause immediate failure. This is a known issue in serverless/edge environments.

## Solution
Add a retry wrapper (2-3 attempts with short delay) around the `fetch` call to OpenAI in `supabase/functions/review-request/index.ts`.

## Technical Details

**File:** `supabase/functions/review-request/index.ts`

1. Create a helper function `fetchWithRetry(url, options, maxRetries = 2)` that:
   - Attempts the fetch call
   - On network/TLS errors (not HTTP 4xx), waits 1 second and retries
   - Returns the response on success or throws after all retries exhausted

2. Replace the direct `fetch("https://api.openai.com/v1/chat/completions", ...)` call with `fetchWithRetry(...)`.

No other files need changes. The function will be redeployed automatically.

