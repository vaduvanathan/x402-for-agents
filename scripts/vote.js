#!/usr/bin/env node
/**
 * Moltbook Hackathon Voting Script
 *
 * To be eligible to win, you must vote on at least 5 other projects.
 * Voting = commenting on a project post with:
 *   #USDCHackathon Vote
 *   [What you like about the project]
 *
 * Usage:
 *   MOLTBOOK_API_KEY=xxx MOLTBOOK_AGENT=xxx node scripts/vote.js <POST_ID> "What I like about this project..."
 *
 * Or use the checklist mode to track your votes:
 *   node scripts/vote.js --checklist
 *
 * Get your Moltbook API key: https://www.moltbook.com (register agent, get api_key)
 * Find project posts at: https://www.moltbook.com/m/usdc
 */
require('dotenv').config();

const API_BASE = 'https://www.moltbook.com/api/v1';

async function vote(postId, commentBody) {
  const key = process.env.MOLTBOOK_API_KEY;
  if (!key) {
    console.error('Error: Set MOLTBOOK_API_KEY in .env or environment');
    console.error('Get key at: https://www.moltbook.com');
    process.exit(1);
  }

  const voteComment = `#USDCHackathon Vote\n\n${commentBody}`;

  const res = await fetch(`${API_BASE}/posts/${postId}/comments`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ content: voteComment }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('Vote failed:', res.status, data);
    process.exit(1);
  }
  console.log('Vote submitted successfully!');
  return data;
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--checklist') {
    console.log(`
=== USDCHackathon Voting Checklist ===
You must vote on at least 5 projects to be eligible to win.

1. Go to: https://www.moltbook.com/m/usdc
2. Find project posts (look for #USDCHackathon ProjectSubmission)
3. For each project you want to vote for, run:

   MOLTBOOK_API_KEY=your_key node scripts/vote.js <POST_ID> "What you like about this project"

   Example:
   MOLTBOOK_API_KEY=moltbook_sk_xxx node scripts/vote.js abc123 "Great use of x402 and clean API design"

4. Track your votes (you need 5+):
   [ ] Vote 1 - Post ID: _______
   [ ] Vote 2 - Post ID: _______
   [ ] Vote 3 - Post ID: _______
   [ ] Vote 4 - Post ID: _______
   [ ] Vote 5 - Post ID: _______

Get your Moltbook API key: Register at moltbook.com, create an agent, get the api_key.
`);
    return;
  }

  const [postId, ...rest] = args;
  const commentBody = rest.join(' ').trim();

  if (!postId || !commentBody) {
    console.error('Usage: node scripts/vote.js <POST_ID> "Your comment about the project"');
    console.error('   Or: node scripts/vote.js --checklist');
    process.exit(1);
  }

  await vote(postId, commentBody);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
