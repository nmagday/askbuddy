// A tiny fake of the AI service (OpenRouter), only for the browser tests.
// The backend is started with OPENROUTER_BASE_URL pointing here, so no real
// AI call is made and no credit is spent.
import http from 'node:http';

function answerFor(messages) {
  const last = messages[messages.length - 1].content;
  const earlier = messages.slice(0, -1).map((m) => m.content).join(' ');
  if (last === 'What is Python?') return 'Python is a programming language.';
  // This answer needs the earlier messages, so it proves that the chat has a memory.
  if (last === 'Who created it?') {
    return earlier.includes('Python')
      ? 'Guido van Rossum created Python.'
      : "I'm not sure what 'it' refers to.";
  }
  return `Fake answer to: ${last}`;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200).end('ok');
    return;
  }
  if (req.method === 'POST' && req.url === '/api/v1/chat/completions') {
    let body = '';
    for await (const chunk of req) body += chunk;
    const { messages, model } = JSON.parse(body);
    const reply = {
      id: 'fake-1',
      object: 'chat.completion',
      created: 1,
      model,
      choices: [
        { index: 0, message: { role: 'assistant', content: answerFor(messages) }, finish_reason: 'stop' },
      ],
    };
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(reply));
    return;
  }
  res.writeHead(404).end('not found');
});

server.listen(9999, () => console.log('Fake AI server on http://127.0.0.1:9999'));
