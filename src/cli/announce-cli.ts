import fs from 'node:fs';
import path from 'node:path';

interface AnnouncementEnvelope {
  taskId: string;
  eventId: string;
  channel?: string;
  target?: string;
  threadId?: string;
  message: string;
  createdAt: string;
}

const dataRoot = path.join(process.cwd(), '.coding-runner-data');
const outboxPath = path.join(dataRoot, 'announcements.outbox.jsonl');
const sentPath = path.join(dataRoot, 'announcements.sent.jsonl');

function readOutbox(): AnnouncementEnvelope[] {
  if (!fs.existsSync(outboxPath)) {
    return [];
  }

  return fs
    .readFileSync(outboxPath, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line) as AnnouncementEnvelope);
}

function readSentIds(): Set<string> {
  if (!fs.existsSync(sentPath)) {
    return new Set();
  }

  return new Set(
    fs
      .readFileSync(sentPath, 'utf8')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => JSON.parse(line).eventId as string),
  );
}

function emitPending(): void {
  const outbox = readOutbox();
  const sentIds = readSentIds();
  const pending = outbox.filter((item) => !sentIds.has(item.eventId));
  process.stdout.write(`${JSON.stringify(pending, null, 2)}\n`);
}

function markSent(eventId: string): void {
  const outbox = readOutbox();
  const match = outbox.find((item) => item.eventId === eventId);
  if (!match) {
    throw new Error(`Unknown eventId: ${eventId}`);
  }

  fs.mkdirSync(dataRoot, { recursive: true });
  fs.appendFileSync(sentPath, `${JSON.stringify({ eventId, sentAt: new Date().toISOString() })}\n`);
  process.stdout.write(`${JSON.stringify({ ok: true, eventId })}\n`);
}

function main(): void {
  const [, , command, arg] = process.argv;

  switch (command) {
    case 'pending':
      emitPending();
      return;
    case 'mark-sent':
      if (!arg) {
        throw new Error('mark-sent requires an eventId');
      }
      markSent(arg);
      return;
    default:
      throw new Error('Usage: node --import tsx src/cli/announce-cli.ts <pending|mark-sent> [eventId]');
  }
}

main();
