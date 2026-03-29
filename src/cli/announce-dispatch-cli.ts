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

function readJsonl(filePath: string): any[] {
  if (!fs.existsSync(filePath)) {
    return [];
  }

  return fs
    .readFileSync(filePath, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function pendingAnnouncements(): AnnouncementEnvelope[] {
  const outbox = readJsonl(outboxPath) as AnnouncementEnvelope[];
  const sentIds = new Set((readJsonl(sentPath) as Array<{ eventId: string }>).map((item) => item.eventId));
  return outbox.filter((item) => !sentIds.has(item.eventId));
}

function main(): void {
  const pending = pendingAnnouncements();
  const payloads = pending.map((item) => ({
    eventId: item.eventId,
    channel: item.channel || 'discord',
    target: item.threadId || item.target,
    message: item.message,
  }));
  process.stdout.write(`${JSON.stringify(payloads, null, 2)}\n`);
}

main();
