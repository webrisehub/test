/**
 * Fetches data from multiple URLs in parallel and returns all results.
 *
 * Performance improvements:
 * - Uses Promise.all() instead of sequential fetch calls for parallel execution
 * - Eliminates race conditions where results array may be incomplete before being returned
 *
 * Readability improvements:
 * - Uses async/await syntax instead of promise chains
 * - Clear error handling with try/catch
 * - Adds TypeScript types for better IDE support
 * - Includes JSDoc comments explaining the function
 *
 * @param urls - Array of URLs to fetch data from
 * @returns Promise resolving to array of fetched JSON data
 * @throws Error if any fetch request fails
 */
export async function fetchData(urls: string[]): Promise<unknown[]> {
  try {
    // Create an array of fetch promises for all URLs
    // Promise.all() executes all requests in parallel instead of sequentially
    const fetchPromises = urls.map((url) =>
      fetch(url)
        .then((res) => res.json())
        .catch((err) => {
          // Log error for debugging and re-throw to maintain error handling
          console.error(`Error fetching ${url}:`, err);
          throw err;
        })
    );

    // Wait for all promises to complete and return results
    const results = await Promise.all(fetchPromises);
    return results;
  } catch (err) {
    console.error("Failed to fetch data:", err);
    throw err;
  }
}

/**
 * Alternative refactored version using async/await syntax.
 * This is more readable and modern, with better error handling per URL.
 *
 * @param urls - Array of URLs to fetch data from
 * @returns Promise resolving to array of fetch results (successful or error objects)
 */
export async function fetchDataWithFallback(
  urls: string[]
): Promise<(unknown | { error: string; url: string })[]> {
  // Use Promise.allSettled to handle both success and failure gracefully
  // This prevents one failed request from failing the entire operation
  const fetchPromises = urls.map(async (url) => {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        return { error: `HTTP ${res.status}`, url };
      }
      return res.json();
    } catch (err) {
      console.error(`Error fetching ${url}:`, err);
      return {
        error: err instanceof Error ? err.message : "Unknown error",
        url,
      };
    }
  });

  // allSettled waits for all promises and returns results without throwing
  const settled = await Promise.allSettled(fetchPromises);

  // Map results to extract values, filtering out settled rejected promises
  return settled
    .map((result) => (result.status === "fulfilled" ? result.value : null))
    .filter((result) => result !== null);
}
