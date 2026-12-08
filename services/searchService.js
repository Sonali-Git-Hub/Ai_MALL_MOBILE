import axios from 'axios';

/**
 * Search Service for AISA
 * Integrates with external search APIs for real-time information
 */

const SEARCH_API_KEY = process.env.SEARCH_API_KEY || '';
const SEARCH_ENGINE_ID = process.env.SEARCH_ENGINE_ID || '';
const SEARCH_PROVIDER = process.env.SEARCH_PROVIDER || 'google'; // google, serpapi, bing

/**
 * Perform web search using configured provider
 */
export async function performWebSearch(query, maxResults = 5) {
    try {
        console.log(`[SEARCH] Performing web search for: "${query}"`);

        if (SEARCH_PROVIDER === 'google' && SEARCH_API_KEY && SEARCH_ENGINE_ID) {
            return await googleCustomSearch(query, maxResults);
        } else if (SEARCH_PROVIDER === 'serpapi' && SEARCH_API_KEY) {
            return await serpApiSearch(query, maxResults);
        } else if (process.env.OPENAI_API_KEY) {
            return await openAIWebSearch(query, maxResults);
        } else {
            // Fallback: return mock data only when neither a Search API nor OpenAI key is configured
            console.warn('[SEARCH] No Search or OpenAI API key configured, using mock data');
            return getMockSearchResults(query);
        }
    } catch (error) {
        console.error('[SEARCH] Error performing web search:', error);
        return null;
    }
}

/**
 * Google Custom Search API
 */
async function googleCustomSearch(query, maxResults) {
    const url = 'https://www.googleapis.com/customsearch/v1';

    const response = await axios.get(url, {
        params: {
            key: SEARCH_API_KEY,
            cx: SEARCH_ENGINE_ID,
            q: query,
            num: maxResults
        }
    });

    if (!response.data.items) {
        return null;
    }

    return {
        results: response.data.items.map(item => ({
            title: item.title,
            snippet: item.snippet,
            link: item.link,
            source: extractDomain(item.link)
        }))
    };
}

/**
 * SerpAPI Search
 */
async function serpApiSearch(query, maxResults) {
    const url = 'https://serpapi.com/search';

    const response = await axios.get(url, {
        params: {
            api_key: SEARCH_API_KEY,
            q: query,
            num: maxResults,
            engine: 'google'
        }
    });

    if (!response.data.organic_results) {
        return null;
    }

    return {
        results: response.data.organic_results.map(item => ({
            title: item.title,
            snippet: item.snippet,
            link: item.link,
            source: extractDomain(item.link)
        }))
    };
}

/**
 * OpenAI built-in Web Search (Responses API `web_search` tool)
 */
async function openAIWebSearch(query, maxResults = 5) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return null;

    const model = process.env.OPENAI_SEARCH_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini';
    const response = await axios.post(
        'https://api.openai.com/v1/responses',
        {
            model,
            tools: [{ type: 'web_search' }],
            input: `Search the web for real-time, verified current information about: "${query}". Provide concise key facts, latest figures/dates, and source details.`,
        },
        {
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            timeout: 45000,
        }
    );

    const output = Array.isArray(response.data?.output) ? response.data.output : [];
    const messageItem = output.find(item => item.type === 'message');
    const textContent = (messageItem?.content || []).find(
        part => part?.type === 'output_text' || typeof part?.text === 'string'
    );
    const summaryText = (textContent?.text || response.data?.output_text || '').trim();
    const annotations = Array.isArray(textContent?.annotations)
        ? textContent.annotations.filter(a => a?.type === 'url_citation' && a?.url)
        : [];

    if (!summaryText && annotations.length === 0) {
        return null;
    }

    const results = [];
    const seenUrls = new Set();

    if (summaryText) {
        const primaryUrl = annotations[0]?.url || 'https://openai.com';
        results.push({
            title: `Live Search Summary: ${query}`,
            snippet: summaryText,
            link: primaryUrl,
            source: annotations[0]?.url ? extractDomain(primaryUrl) : 'Web Search',
        });
        if (annotations[0]?.url) {
            seenUrls.add(annotations[0].url);
        }
    }

    for (const citation of annotations) {
        if (results.length >= maxResults) break;
        if (!citation.url || seenUrls.has(citation.url)) continue;
        seenUrls.add(citation.url);

        const start = Math.max(0, (citation.start_index || 0) - 140);
        const end = Math.min(summaryText.length, (citation.end_index || citation.start_index || 0) + 40);
        const excerpt =
            summaryText && end > start
                ? summaryText.slice(start, end).trim()
                : citation.title || `Source for ${query}`;

        results.push({
            title: citation.title || extractDomain(citation.url),
            snippet: excerpt,
            link: citation.url,
            source: extractDomain(citation.url),
        });
    }

    return results.length > 0 ? { results } : null;
}

/**
 * Extract domain from URL
 */
function extractDomain(url) {
    try {
        const urlObj = new URL(url);
        return urlObj.hostname.replace('www.', '');
    } catch {
        return 'Unknown Source';
    }
}

/**
 * Mock search results for testing (when no API key)
 */
function getMockSearchResults(query) {
    return {
        results: [
            {
                title: `Latest information about ${query}`,
                snippet: `This is a mock search result for "${query}". Configure SEARCH_API_KEY and SEARCH_ENGINE_ID in .env to enable real web search.`,
                link: 'https://example.com',
                source: 'example.com'
            }
        ]
    };
}

export { SEARCH_API_KEY, SEARCH_ENGINE_ID, SEARCH_PROVIDER };

