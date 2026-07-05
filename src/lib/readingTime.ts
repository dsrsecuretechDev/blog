export function calculateReadingTime(content: string): number {
  const wordsPerMinute = 225;
  const cleanContent = content.replace(/<\/?[^>]+(>|$)/g, ""); // Strip HTML/Markdown tags
  const words = cleanContent.trim().split(/\s+/).filter((w) => w.length > 0);
  const time = Math.ceil(words.length / wordsPerMinute);
  return time > 0 ? time : 1;
}
