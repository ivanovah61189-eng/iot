interface MessageEntry {
  topic: string;
  payload: string;
  timestamp: Date;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function renderMessageRow(msg: MessageEntry): string {
  return `
    <div class="message-row">
      <span class="message-time">${formatTime(msg.timestamp)}</span>
      <span class="message-topic" title="${msg.topic}">${msg.topic}</span>
      <span class="message-payload">${escapeHtml(msg.payload)}</span>
    </div>
  `;
}

export function renderMessageLog(messages: MessageEntry[]): string {
  if (messages.length === 0) {
    return `
      <div class="empty-state">
        <span class="empty-icon">📭</span>
        <span>No messages yet. Subscribe to a topic to start receiving messages.</span>
      </div>
    `;
  }

  return messages.map((msg) => renderMessageRow(msg)).join('');
}

function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
