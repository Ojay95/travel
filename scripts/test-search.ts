import fs from 'fs';
import path from 'path';
import { findSimilarDestinations } from '../src/lib/vectorSearch';

// Function to load the GEMINI_API_KEY from env or .env.local
function loadApiKey(): string | null {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY') {
    return process.env.GEMINI_API_KEY;
  }
  try {
    const envPath = path.join(process.cwd(), '.env.local');
    if (fs.existsSync(envPath)) {
      const content = fs.readFileSync(envPath, 'utf8');
      const lines = content.split('\n');
      for (const line of lines) {
        if (line.trim().startsWith('GEMINI_API_KEY=')) {
          const key = line.split('=')[1].replace(/['"\r]/g, '').trim();
          if (key && key !== 'MY_GEMINI_API_KEY') {
            return key;
          }
        }
      }
    }
  } catch (e) {
    // Silent fail, fallback to keyword search
  }
  return null;
}

async function main() {
  console.log('=== Destination Vector/Keyword Search Test ===');
  
  // Set GEMINI_API_KEY in environment if found in .env.local
  const apiKey = loadApiKey();
  if (apiKey) {
    process.env.GEMINI_API_KEY = apiKey;
    console.log('[TestSearch] Found Gemini API key. Attempting semantic vector search...');
  } else {
    console.log('[TestSearch] No Gemini API key found. Vector search will fallback to keyword matching.');
  }

  // Get query from command line arguments or use a default one
  const query = process.argv[2] || 'historic temples and traditional culture in Japan';
  console.log(`Search Query: "${query}"\n`);

  try {
    const results = await findSimilarDestinations(query, 3);
    
    console.log('--- Search Results ---');
    if (results.length === 0) {
      console.log('No matching destinations found.');
    } else {
      results.forEach((res, index) => {
        console.log(`\n[${index + 1}] ${res.destination.name}, ${res.destination.country}`);
        console.log(`    Tagline:  "${res.destination.tagline}"`);
        console.log(`    Region:   ${res.destination.region}`);
        console.log(`    Method:   ${res.method} (Score: ${res.score.toFixed(4)})`);
      });
    }
    console.log('\n=============================================');
  } catch (error) {
    console.error('[TestSearch] Error running test search:', error);
  }
}

main();
