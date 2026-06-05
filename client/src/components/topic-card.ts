export function renderTopicChip(topic: string): string {
  return `
    <span class="topic-chip">
      <span class="chip-text">${topic}</span>
      <button class="chip-remove" data-topic="${topic}" title="Unsubscribe from ${topic}">✕</button>
    </span>
  `;
}
