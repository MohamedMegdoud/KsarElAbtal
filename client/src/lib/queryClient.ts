import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const token = localStorage.getItem("auth_token");
  const headers: Record<string, string> = {};
  
  if (data) {
    headers["Content-Type"] = "application/json";
  }
  
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const token = localStorage.getItem("auth_token");
    const headers: Record<string, string> = {};
    
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    // Build URL properly from queryKey - fix encoding issue
    const [firstSegment, ...remainingSegments] = queryKey;
    const searchParams = new URLSearchParams();
    
    // Handle the first segment as the base path (don't encode leading slash)
    let url = typeof firstSegment === 'string' ? firstSegment : '/' + String(firstSegment);
    
    // Process remaining segments
    for (const segment of remainingSegments) {
      if (typeof segment === 'string' || typeof segment === 'number') {
        // Add encoded path segments
        url += '/' + encodeURIComponent(segment.toString());
      } else if (typeof segment === 'object' && segment !== null) {
        // Convert object segments to search parameters
        Object.entries(segment as Record<string, any>).forEach(([key, value]) => {
          if (value !== undefined && value !== null && value !== '') {
            searchParams.set(key, String(value));
          }
        });
      }
    }
    
    // Ensure URL starts with '/'
    if (!url.startsWith('/')) {
      url = '/' + url;
    }
    
    // Append search parameters if any
    if (searchParams.toString()) {
      url += '?' + searchParams.toString();
    }

    const res = await fetch(url, {
      headers,
      credentials: "include",
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
